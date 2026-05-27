import React from 'react'
import { Link } from 'react-router-dom'

export default function Landing() {
  return (
    <div className="public-layout">
      <div className="public-header">
        <Link to="/login" className="public-logo" title="Staff Login">LendIT</Link>
      </div>

      <div className="center-page">
        <div className="landing-container" style={{ maxWidth: 1100, width: '100%' }}>
          <div className="hero surface-card" style={{ padding: 36 }}>
            <div className="hero-left">
              <h1 className="hero-heading">Borrow Campus Multimedia Equipment</h1>
              <div className="accent-underline" />
              <p className="hero-sub">Simple scheduling. Verified by EVSU email.</p>

              <div className="hero-ctas" style={{ marginTop: 18 }}>
                <Link to="/request" className="btn btn-primary" style={{ padding: '12px 22px', fontSize: 16 }}>Request Now</Link>
              </div>
            </div>

            <div className="hero-right">
              <div className="card-surface" style={{ padding: 16, textAlign: 'center' }}>
                <div style={{ fontWeight: 800, color: 'var(--primary)' }}>Equipment Lending System</div>
                <div style={{ color: 'var(--text-gray)', marginTop: 6 }}>Eastern Visayas State University — Ormoc Campus</div>
              </div>
            </div>
          </div>

          <section id="how" className="how-steps" style={{ marginTop: 20 }}>
            <div className="step-card surface-card">
              <div className="step-icon">1</div>
              <div className="step-title">Pick Items</div>
              <div className="step-desc">Select the gear you need from our inventory.</div>
            </div>

            <div className="step-card surface-card">
              <div className="step-icon">2</div>
              <div className="step-title">Choose Time</div>
              <div className="step-desc">Set your borrow and return schedule.</div>
            </div>

            <div className="step-card surface-card">
              <div className="step-icon">3</div>
              <div className="step-title">Verify & Submit</div>
              <div className="step-desc">Confirm via EVSU email OTP and submit your</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
