const prisma = require('../config/prisma');
const { roundMoney } = require('../services/discountCalculator');

function getDateRange({ period = '6m', startDate, endDate }) {
  const now = new Date();
  let start = new Date();
  let end = now;

  if (period === 'custom' && startDate && endDate) {
    start = new Date(`${startDate}T00:00:00.000Z`);
    end = new Date(`${endDate}T23:59:59.999Z`);
    return { start, end };
  }

  switch (period) {
    case '30d':
      start.setDate(now.getDate() - 30);
      break;
    case '3m':
      start.setMonth(now.getMonth() - 3);
      break;
    case '12m':
      start.setMonth(now.getMonth() - 12);
      break;
    case '6m':
    default:
      start.setMonth(now.getMonth() - 6);
      break;
  }

  return { start, end };
}

function monthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const [y, m] = key.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
}

// Dashboard Principal
async function dashboardSummary(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [allPurchases, activeLists, recentPurchases] = await Promise.all([
      prisma.purchase.findMany({
        where: { userId },
        orderBy: { purchaseDate: 'desc' },
      }),
      prisma.shoppingList.findMany({
        where: { userId, status: { in: ['DRAFT', 'IN_PROGRESS'] } },
        include: { _count: { select: { items: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 4,
      }),
      prisma.purchase.findMany({
        where: { userId },
        orderBy: { purchaseDate: 'desc' },
        take: 4,
      }),
    ]);

    const monthPurchases = allPurchases.filter((p) => new Date(p.purchaseDate) >= startOfMonth);
    const totalSpentMonth = roundMoney(
      monthPurchases.reduce((acc, p) => acc + Number(p.finalTotal), 0)
    );
    const totalAll = allPurchases.reduce((acc, p) => acc + Number(p.finalTotal), 0);
    const avgPerPurchase = allPurchases.length ? roundMoney(totalAll / allPurchases.length) : 0;
    const lastPurchase = allPurchases[0] || null;

    // Agrupamento mensal (últimos 6 meses)
    const monthlyMap = {};
    allPurchases
      .filter((p) => new Date(p.purchaseDate) >= sixMonthsAgo)
      .forEach((p) => {
        const k = monthKey(p.purchaseDate);
        monthlyMap[k] = roundMoney((monthlyMap[k] || 0) + Number(p.finalTotal));
      });

    const monthlySeries = Object.keys(monthlyMap)
      .sort()
      .map((k) => ({ key: k, label: monthLabel(k), total: monthlyMap[k] }));

    return res.json({
      success: true,
      data: {
        cards: {
          totalSpentMonth,
          monthPurchaseCount: monthPurchases.length,
          avgPerPurchase,
          lastPurchase: lastPurchase
            ? {
                id: lastPurchase.id,
                name: lastPurchase.listNameSnapshot,
                total: Number(lastPurchase.finalTotal),
                date: lastPurchase.purchaseDate,
              }
            : null,
        },
        monthlySeries,
        activeLists: activeLists.map((l) => ({
          id: l.id,
          name: l.name,
          status: l.status,
          itemCount: l._count.items,
        })),
        recentPurchases: recentPurchases.map((p) => ({
          id: p.id,
          name: p.listNameSnapshot,
          date: p.purchaseDate,
          finalTotal: Number(p.finalTotal),
          itemCount: p.itemCount,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

// Relatório 1 — Média de gastos
async function expenses(req, res, next) {
  try {
    const { start, end } = getDateRange(req.query);
    const purchases = await prisma.purchase.findMany({
      where: {
        userId: req.user.id,
        purchaseDate: { gte: start, lte: end },
      },
      orderBy: { purchaseDate: 'asc' },
    });

    const totalSpent = roundMoney(purchases.reduce((acc, p) => acc + Number(p.finalTotal), 0));
    const avgPerPurchase = purchases.length ? roundMoney(totalSpent / purchases.length) : 0;

    const monthlyMap = {};
    purchases.forEach((p) => {
      const k = monthKey(p.purchaseDate);
      monthlyMap[k] = roundMoney((monthlyMap[k] || 0) + Number(p.finalTotal));
    });

    const series = Object.keys(monthlyMap)
      .sort()
      .map((k) => ({ key: k, label: monthLabel(k), total: monthlyMap[k] }));

    const avgMonthly = series.length ? roundMoney(totalSpent / series.length) : 0;

    return res.json({
      success: true,
      data: {
        purchaseCount: purchases.length,
        totalSpent,
        avgPerPurchase,
        avgMonthly,
        series,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Relatório 2 — Variação de preços de um produto
async function priceHistory(req, res, next) {
  try {
    const { productId } = req.query;
    const { start, end } = getDateRange(req.query);

    if (!productId) {
      return res.json({ success: true, data: { items: [], summary: null } });
    }

    const items = await prisma.purchaseItem.findMany({
      where: {
        productId,
        purchase: {
          userId: req.user.id,
          purchaseDate: { gte: start, lte: end },
        },
      },
      include: { purchase: { select: { purchaseDate: true } } },
      orderBy: { purchase: { purchaseDate: 'asc' } },
    });

    if (!items.length) {
      return res.json({ success: true, data: { series: [], summary: null } });
    }

    const prices = items.map((i) => Number(i.unitPrice));
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const avgPrice = roundMoney(prices.reduce((a, b) => a + b, 0) / prices.length);
    const firstPrice = prices[0];
    const lastPrice = prices[prices.length - 1];
    const variationPct = firstPrice > 0 ? roundMoney(((lastPrice - firstPrice) / firstPrice) * 100) : 0;

    const series = items.map((i) => ({
      date: i.purchase.purchaseDate,
      label: new Date(i.purchase.purchaseDate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
      unitPrice: Number(i.unitPrice),
      unit: i.unit,
      brand: i.brandNameSnapshot || 'Sem marca',
    }));

    return res.json({
      success: true,
      data: {
        summary: { minPrice, maxPrice, avgPrice, variationPct, unit: items[0].unit },
        series,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Relatório 3 — Comparação entre marcas
async function brandComparison(req, res, next) {
  try {
    const { productId } = req.query;
    const { start, end } = getDateRange(req.query);

    if (!productId) {
      return res.json({ success: true, data: { brands: [] } });
    }

    const items = await prisma.purchaseItem.findMany({
      where: {
        productId,
        purchase: {
          userId: req.user.id,
          purchaseDate: { gte: start, lte: end },
        },
      },
      include: { purchase: { select: { purchaseDate: true } } },
      orderBy: { purchase: { purchaseDate: 'desc' } },
    });

    const byBrand = {};
    items.forEach((i) => {
      const name = i.brandNameSnapshot || 'Sem marca';
      const key = `${name} (${i.unit})`;
      if (!byBrand[key]) {
        byBrand[key] = { brand: name, unit: i.unit, prices: [], lastPrice: Number(i.unitPrice) };
      }
      byBrand[key].prices.push(Number(i.unitPrice));
    });

    const brands = Object.values(byBrand)
      .map((b) => ({
        brand: b.brand,
        unit: b.unit,
        avgPrice: roundMoney(b.prices.reduce((a, c) => a + c, 0) / b.prices.length),
        minPrice: Math.min(...b.prices),
        maxPrice: Math.max(...b.prices),
        lastPrice: b.lastPrice,
        records: b.prices.length,
      }))
      .sort((a, b) => a.avgPrice - b.avgPrice);

    return res.json({ success: true, data: { brands } });
  } catch (err) {
    next(err);
  }
}

// Relatório 4 — Descontos e economia
async function discounts(req, res, next) {
  try {
    const { start, end } = getDateRange(req.query);
    const items = await prisma.purchaseItem.findMany({
      where: {
        discountAmount: { gt: 0 },
        purchase: {
          userId: req.user.id,
          purchaseDate: { gte: start, lte: end },
        },
      },
      include: {
        category: true,
        purchase: { select: { purchaseDate: true } },
      },
      orderBy: { purchase: { purchaseDate: 'asc' } },
    });

    const totalSaved = roundMoney(items.reduce((acc, i) => acc + Number(i.discountAmount), 0));
    const promoCount = items.length;

    const byCategoryMap = {};
    const monthlyMap = {};

    items.forEach((i) => {
      const cat = i.category.name;
      byCategoryMap[cat] = roundMoney((byCategoryMap[cat] || 0) + Number(i.discountAmount));

      const k = monthKey(i.purchase.purchaseDate);
      monthlyMap[k] = roundMoney((monthlyMap[k] || 0) + Number(i.discountAmount));
    });

    const byCategory = Object.entries(byCategoryMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    const monthlySeries = Object.keys(monthlyMap)
      .sort()
      .map((k) => ({ key: k, label: monthLabel(k), total: monthlyMap[k] }));

    return res.json({
      success: true,
      data: { totalSaved, promoCount, byCategory, monthlySeries },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  dashboardSummary,
  expenses,
  priceHistory,
  brandComparison,
  discounts,
};