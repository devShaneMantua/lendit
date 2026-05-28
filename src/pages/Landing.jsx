import React from 'react'
import { Link } from 'react-router-dom'

export default function Landing() {
  return (
    <div className="public-layout">
      <div className="public-header">
        <Link to="/login" className="public-logo" title="Staff Login">LendIT</Link>
      </div>

      <div className="center-page">
        <div className="landing-container">
          <div className="hero surface-card">
            <div className="hero-left">
              <h1 className="hero-heading">Multimedia Equipment Lending System</h1>
              <div className="accent-underline" />
              <p className="hero-sub">A digital request system for EVSU Ormoc Campus that allows students and faculty to borrow multimedia equipment for academic activities.</p>

              <div className="hero-ctas">
                <Link to="/request" className="btn btn-primary hero-cta">Request Now</Link>
              </div>
            </div>

            <div className="hero-right">
              <img src="/images/pic.png" alt="Equipment lending illustration" className="hero-image" />
            </div>
          </div>

          <section id="how" className="how-steps">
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
              <div className="step-desc">Submit and Confirm via EVSU email OTP</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
