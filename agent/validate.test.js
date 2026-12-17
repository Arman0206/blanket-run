import test from "node:test";
import assert from "node:assert";
import { validateMatch } from "./validate.js";
import { stock, requests } from "./data.js";

const check = (stockId, qty = 30) =>
  validateMatch({ stockId, reason: "ok" }, { ...requests[0], qty }, stock).stockId;

test("valid", () => assert.equal(check("st1"), "st1"));
test("wrong item", () => assert.equal(check("st3"), null));
test("not enough", () => assert.equal(check("st1", 50), null));
test("unknown stock", () => assert.equal(check("zz"), null));