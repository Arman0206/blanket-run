import { useEffect, useState } from "react";
import {
  listStock,
  listRequests,
  createRequest,
  matchRequest,
  createClaim,
  cancelClaim,
} from "./api.js";
import "./index.css";

export default function App() {
  const [stockItems, setStockItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loadingLists, setLoadingLists] = useState(false);

  const [shelterId, setShelterId] = useState("s1");
  const [reqItem, setReqItem] = useState("blanket");
  const [reqQty, setReqQty] = useState("15");
  const [createReqLoading, setCreateReqLoading] = useState(false);

  const [matchingId, setMatchingId] = useState("");
  const [matchResult, setMatchResult] = useState(null);

  const [requestId, setRequestId] = useState("");
  const [stockId, setStockId] = useState("");
  const [qty, setQty] = useState("");
  const [volunteer, setVolunteer] = useState("");
  const [claimLoading, setClaimLoading] = useState(false);

  const [cancelId, setCancelId] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);

  const [claims, setClaims] = useState([]);
  const [banner, setBanner] = useState(null);

  async function refreshData() {
    setLoadingLists(true);
    try {
      const [stockRes, reqRes] = await Promise.all([listStock(), listRequests()]);
      setStockItems(Array.isArray(stockRes?.items) ? stockRes.items : []);
      setRequests(Array.isArray(reqRes?.items) ? reqRes.items : []);
    } catch (err) {
      setBanner({
        type: "error",
        text: `[${err.status || "ERR"}] ${err.message}`,
      });
    } finally {
      setLoadingLists(false);
    }
  }

  useEffect(() => {
    refreshData();
  }, []);

  async function handleCreateRequest(e) {
    e.preventDefault();
    setCreateReqLoading(true);
    setBanner(null);

    try {
      const payload = {
        shelterId: shelterId.trim(),
        item: reqItem.trim(),
        qty: Number(reqQty),
      };
      const created = await createRequest(payload);
      await refreshData();
      if (created?.requestId) {
        setRequestId(created.requestId);
        setQty(String(payload.qty));
      }
      setBanner({
        type: "success",
        text: `Request ${created.requestId || ""} created for ${payload.shelterId} (${payload.qty} ${payload.item}).`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: `[${err.status || "ERR"}] ${err.message}`,
      });
    } finally {
      setCreateReqLoading(false);
    }
  }

  async function handleFindMatch(req) {
    setMatchingId(req.requestId);
    setBanner(null);

    try {
      const res = await matchRequest(req.requestId);
      const suggestion = res?.suggestion ?? null;
      setMatchResult({ request: req, suggestion });

      if (suggestion?.stockId) {
        setRequestId(req.requestId);
        setStockId(suggestion.stockId);
        setQty(String(req.qty));
        setBanner({
          type: "success",
          text: `Matched ${req.requestId} -> ${suggestion.stockId}. Claim form pre-filled.`,
        });
      } else {
        setBanner({
          type: "error",
          text: `No matching stock suggestion found for ${req.requestId}.`,
        });
      }
    } catch (err) {
      setBanner({
        type: "error",
        text: `[${err.status || "ERR"}] ${err.message}`,
      });
    } finally {
      setMatchingId("");
    }
  }

  async function handleClaimSubmit(e) {
    e.preventDefault();
    setClaimLoading(true);
    setBanner(null);

    try {
      const payload = {
        requestId: requestId.trim(),
        stockId: stockId.trim(),
        qty: Number(qty),
        volunteer: volunteer.trim(),
      };
      const created = await createClaim(payload);
      setClaims((prev) => [created, ...prev]);
      if (created?.claimId) {
        setCancelId(created.claimId);
      }
      await refreshData();
      setBanner({
        type: "success",
        text: `Claim created (${created.claimId}) — status: ${created.status}`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: `[${err.status || "ERR"}] ${err.message}`,
      });
    } finally {
      setClaimLoading(false);
    }
  }

  async function handleCancelSubmit(e) {
    e.preventDefault();
    if (!cancelId.trim()) return;
    setCancelLoading(true);
    setBanner(null);

    try {
      const targetClaim = claims.find((c) => c.claimId === cancelId.trim());
      const result = await cancelClaim(cancelId.trim());
      setClaims((prev) =>
        prev.map((c) =>
          c.claimId === result.claimId ? { ...c, status: result.status } : c
        )
      );
      await refreshData();

      if (targetClaim?.requestId) {
        const reqObj = requests.find((r) => r.requestId === targetClaim.requestId) || {
          requestId: targetClaim.requestId,
          qty: targetClaim.qty,
        };
        const matchRes = await matchRequest(reqObj.requestId);
        const suggestion = matchRes?.suggestion ?? null;
        setMatchResult({ request: reqObj, suggestion });

        if (suggestion?.stockId) {
          setRequestId(reqObj.requestId);
          setStockId(suggestion.stockId);
          setQty(String(reqObj.qty));
        }
      }

      setBanner({
        type: "success",
        text: `Claim ${result.claimId} updated to status: ${result.status} — match re-evaluated.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: `[${err.status || "ERR"}] ${err.message}`,
      });
    } finally {
      setCancelLoading(false);
    }
  }

  return (
    <main className="page">
      <header className="header">
        <div>
          <p className="eyebrow">Blanket Run</p>
          <h1>Stock, Requests, Matching &amp; Claims</h1>
        </div>
        <span className="endpoint-pill">
          API: {import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3000/dev"}
        </span>
      </header>

      {banner && (
        <div className={`banner ${banner.type}`} role="status">
          {banner.text}
        </div>
      )}

      {matchResult && (
        <section className="card">
          <h2>Match Suggestion</h2>
          {matchResult.suggestion ? (
            <div>
              <p>
                <strong>Request:</strong> {matchResult.request.requestId}
                {matchResult.request.shelterId ? ` (${matchResult.request.shelterId})` : ""}
                {" · "}
                <strong>Suggested Stock:</strong> {matchResult.suggestion.stockId}
                {" · "}
                <strong>Qty:</strong> {matchResult.request.qty}
              </p>
              <p className="muted">{matchResult.suggestion.reason}</p>
            </div>
          ) : (
            <p className="muted">
              No stock item matched request <strong>{matchResult.request.requestId}</strong>.
            </p>
          )}
        </section>
      )}

      <section className="grid">
        <div className="card">
          <div className="card-head">
            <h2>Stock List (GET /stock)</h2>
            <button type="button" className="secondary" onClick={refreshData} disabled={loadingLists}>
              {loadingLists ? "Refreshing..." : "Refresh"}
            </button>
          </div>
          {stockItems.length === 0 ? (
            <p className="muted">No stock items available.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Stock ID</th>
                    <th>Point ID</th>
                    <th>Item</th>
                    <th>Available</th>
                  </tr>
                </thead>
                <tbody>
                  {stockItems.map((s) => (
                    <tr key={s.stockId}>
                      <td>{s.stockId}</td>
                      <td>{s.pointId}</td>
                      <td>{s.item}</td>
                      <td>{s.available}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Create Request (POST /requests)</h2>
          <form onSubmit={handleCreateRequest}>
            <label>
              Shelter ID
              <select value={shelterId} onChange={(e) => setShelterId(e.target.value)}>
                <option value="s1">s1</option>
                <option value="s2">s2</option>
              </select>
            </label>

            <label>
              Item
              <input
                type="text"
                value={reqItem}
                onChange={(e) => setReqItem(e.target.value)}
                placeholder="blanket"
                required
              />
            </label>

            <label>
              Quantity
              <input
                type="number"
                min="1"
                step="1"
                value={reqQty}
                onChange={(e) => setReqQty(e.target.value)}
                required
              />
            </label>

            <button type="submit" disabled={createReqLoading}>
              {createReqLoading ? "Creating Request..." : "Create Request"}
            </button>
          </form>
        </div>
      </section>

      <section className="card">
        <h2>Requests &amp; Find Match</h2>
        {requests.length === 0 ? (
          <p className="muted">No requests found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Shelter ID</th>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.requestId}>
                    <td>{r.requestId}</td>
                    <td>{r.shelterId}</td>
                    <td>{r.item}</td>
                    <td>{r.qty}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleFindMatch(r)}
                        disabled={matchingId === r.requestId}
                      >
                        {matchingId === r.requestId ? "Matching..." : "Find match"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid">
        <form className="card" onSubmit={handleClaimSubmit}>
          <h2>Create Claim (POST /claims)</h2>

          <label>
            Request ID
            <input
              type="text"
              value={requestId}
              onChange={(e) => setRequestId(e.target.value)}
              placeholder="r1"
              required
            />
          </label>

          <label>
            Stock ID
            <input
              type="text"
              value={stockId}
              onChange={(e) => setStockId(e.target.value)}
              placeholder="st1"
              required
            />
          </label>

          <label>
            Quantity
            <input
              type="number"
              min="1"
              step="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
            />
          </label>

          <label>
            Volunteer
            <input
              type="text"
              value={volunteer}
              onChange={(e) => setVolunteer(e.target.value)}
              placeholder="Volunteer name or ID"
              required
            />
          </label>

          <button type="submit" disabled={claimLoading}>
            {claimLoading ? "Submitting Claim..." : "Claim Stock"}
          </button>
        </form>

        <form className="card" onSubmit={handleCancelSubmit}>
          <h2>Cancel Claim (POST /claims/&#123;id&#125;/cancel)</h2>

          <label>
            Claim ID
            <input
              type="text"
              value={cancelId}
              onChange={(e) => setCancelId(e.target.value)}
              placeholder="clm-xxxxxxxx"
              required
            />
          </label>

          <button type="submit" className="secondary" disabled={cancelLoading}>
            {cancelLoading ? "Cancelling..." : "Cancel Claim"}
          </button>
        </form>
      </section>

      <section className="card history">
        <h2>Session Claims Log</h2>
        {claims.length === 0 ? (
          <p className="muted">No claims created in this session yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Claim ID</th>
                  <th>Request</th>
                  <th>Stock</th>
                  <th>Qty</th>
                  <th>Volunteer</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((c) => (
                  <tr key={c.claimId}>
                    <td>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => setCancelId(c.claimId)}
                      >
                        {c.claimId}
                      </button>
                    </td>
                    <td>{c.requestId}</td>
                    <td>{c.stockId}</td>
                    <td>{c.qty}</td>
                    <td>{c.volunteer}</td>
                    <td>
                      <span className={`badge ${c.status}`}>{c.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
