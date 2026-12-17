const fail = (reason) => ({ stockId: null, qty: 0, reason });

export function validateMatch(result, request, stock) {
  const s = stock.find((x) => x.stockId === result?.stockId);
  if (!s) return fail(result?.reason || "No suitable stock");
  if (s.item !== request.item) return fail("Wrong item suggested");
  if (s.available < request.qty) return fail("Not enough stock");
  return { stockId: s.stockId, qty: request.qty, reason: result.reason };
}