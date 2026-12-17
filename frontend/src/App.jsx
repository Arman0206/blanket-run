import { useState } from "react";
import { createClaim, cancelClaim } from "./api.js";
import "./index.css";

export default function App() {
  const [requestId, setRequestId] = useState("r1");
  const [stockId, setStockId] = useState("st1");
  const [qty, setQty] = useState("30");
  const [volunteer, setVolunteer] = useState("");
  const [claimLoading, setClaimLoading] = useState(false);

  const [cancelId, setCancelId] = useState("");
  const [cancelLoading, setCancelLoading] = useState(false);

  const [claims, setClaims] = useState([]);
  const [banner, setBanner] = useState(null);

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
      const result = await cancelClaim(cancelId.trim());
      setClaims((prev) =>
        prev.map((c) =>
          c.claimId === result.claimId ? { ...c, status: result.status } : c
        )
      );
      setBanner({
        type: "success",
        text: `Claim ${result.claimId} updated to status: ${result.status}`,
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
          <h1>Claims &amp; Cancellations</h1>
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
