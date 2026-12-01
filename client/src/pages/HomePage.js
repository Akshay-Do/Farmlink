import React from 'react';
import {  
  FaArrowRight, 
  FaCheckCircle, 
  FaBolt 
} from 'react-icons/fa';
import { MdCancel } from "react-icons/md";
import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div className="hp-page">

      {/* HERO SECTION */}
      <section className="hp-hero" id="platform-overview">
        <div className="hp-hero-grid">
          <div className="hp-hero-left">
            <div className="hp-badge">
              <FaBolt size={12} color="#059669" />
              <span>Decentralized Harvest Aggregation for Smallholder Farmers</span>
            </div>

            <h1 className="hp-hero-title">
              Pool Your Harvest. <br />
              <span className="hp-text-emerald">Command Wholesale Prices.</span> <br />
              Zero Middlemen.
            </h1>

            <p className="hp-hero-subtitle">
              FarmLink connects regional farmer clusters directly to vetted commercial off-takers through automated batch aggregation, certified weigh-bridge hubs, and guaranteed scheduled payouts.
            </p>

            <div className="hp-hero-actions">
              <Link to="/signup" className="hp-btn-hero-primary">
                Register Your Farm <FaArrowRight size={14} />
              </Link>
              <Link to="/marketplace" className="hp-btn-hero-outline">
                Explore Marketplace Batches
              </Link>
            </div>

            <div className="hp-hero-features">
              <span className="hp-feature-item"><FaCheckCircle color="#059669" /> Zero hidden middleman fees</span>
              <span className="hp-feature-item"><FaCheckCircle color="#059669" /> Instant M-PESA & bank settlements</span>
            </div>
          </div>

          <div className="hp-hero-right">
            <div className="hp-card">
              <div className="hp-card-header">
                <div>
                  <h3 className="hp-card-title">Meru Highland Russet Potatoes</h3>
                  <p className="hp-card-code">Batch #MRU-POT-2024</p>
                </div>
                <span className="hp-badge-ready">BATCH READY</span>
              </div>

              <div className="hp-card-progress-wrapper">
                <div className="hp-progress-labels">
                  <span>Cluster Target: 20,000 kg</span>
                  <span className="hp-text-dark-emerald">18,450 kg (92%)</span>
                </div>
                <div className="hp-progress-track">
                  <div className="hp-progress-bar" style={{ width: '92%' }} />
                </div>
                <p className="hp-progress-sub">1,550 kg remaining to close pool</p>
              </div>

              <div className="hp-pledges-feed">
                <div className="hp-pledge-row">
                  <span>• Caroline K. (Tigania East)</span>
                  <strong>+1,200 kg</strong>
                </div>
                <div className="hp-pledge-row">
                  <span>• Mutuma M. (Imenti South)</span>
                  <strong>+850 kg</strong>
                </div>
              </div>

              <div className="hp-price-box">
                <div>
                  <span className="hp-price-label">INSTITUTIONAL OFF-TAKE</span>
                  <p className="hp-price-sub">Guaranteed Contract Rate</p>
                </div>
                <div className="hp-price-val-container">
                  <span className="hp-price-bid">Bid Price: </span>
                  <span className="hp-price-val">KSH64/kg</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* METRICS BAR */}
      <section className="hp-metrics">
        <div className="hp-metrics-grid">
          <div className="hp-metric-card">
            <p className="hp-metric-label">ACTIVE AGGREGATION</p>
            <p className="hp-metric-value">80,700 <span className="hp-metric-unit">kg</span></p>
            <p className="hp-metric-sub">Aggregated This Month</p>
          </div>
          <div className="hp-metric-card">
            <p className="hp-metric-label">HOMESTEADS SCALED</p>
            <p className="hp-metric-value">400+</p>
            <p className="hp-metric-sub">Verified Smallholders</p>
          </div>
          <div className="hp-metric-card">
            <p className="hp-metric-label">FARMER FEES</p>
            <p className="hp-metric-value">KSH0</p>
            <p className="hp-metric-sub">Platform Listing Fee</p>
          </div>
        </div>
      </section>

      {/* HOW AGGREGATION WORKS */}
      <section className="hp-how-section" id="how-it-works">
        <div className="hp-section-header">
          <span className="hp-section-sub">TRANSPARENT LIFECYCLE</span>
          <h2 className="hp-section-title">How Aggregation Works for Smallholders</h2>
        </div>
        <div className="hp-steps-grid">
          <div className="hp-step-card">
            <span className="hp-step-num">01</span>
            <h3 className="hp-step-title">Pledge Harvest</h3>
            <p className="hp-step-desc">Log your expected crop yield and harvest week in kg under 30 seconds via the FarmLink web app.</p>
          </div>

          <div className="hp-step-card">
            <span className="hp-step-num hp-step-num-dark">02</span>
            <h3 className="hp-step-title">Cluster Aggregation</h3>
            <p className="hp-step-desc">FarmLink helps nearby smallholders to pool harvests into standardized bulk commercial lots attracting high-volume processors.</p>
          </div>

          <div className="hp-step-card">
            <span className="hp-step-num hp-step-num-green">03</span>
            <h3 className="hp-step-title">Guaranteed Payout</h3>
            <p className="hp-step-desc">Certified weigh-in at your regional hub triggers an instant digital receipt releasing escrow funds directly to M-PESA.</p>
          </div>
        </div>
      </section>

      {/* PRICING COMPARISON */}
      <section className="hp-comparison" id="impact">
        <div className="hp-comparison-container">
          <div className="hp-section-header">
            <span className="hp-section-sub">TANGIBLE ECONOMICS</span>
            <h2 className="hp-section-title">The Power of Collective Volume</h2>
          </div>
          <div className="hp-comparison-grid">
            <div className="hp-trad-card">
              <span className="hp-trad-badge">Traditional Farm-Gate Selling</span>
              <h3 className="hp-comp-title">Uncertain, High Arbitrage</h3>
              <ul className="hp-comp-list  hp-farmlink-dlist">
                <li><MdCancel /> Brokers take 35% - 45% of total margin</li>
                <li><MdCancel /> Average 18% post-harvest spoilage waiting for off-taker</li>
                <li><MdCancel /> Unpredictable 14–21 day delayed cash settlements</li>
              </ul>
              <div className="hp-comp-footer">
                <span className="hp-text-muted">Average Realized Price</span>
                <span className="hp-trad-price">KSH40/kg</span>
              </div>
            </div>

            <div className="hp-farmlink-card">
              <span className="hp-farmlink-badge">FarmLink Aggregate Pooling</span>
              <h3 className="hp-comp-title">Secured, Institutional Value</h3>
              <ul className="hp-comp-list hp-farmlink-list">
                <li><FaCheckCircle color="#34d399" /> +35% Higher price realization via direct contract matching</li>
                <li><FaCheckCircle color="#34d399" /> Zero near-farm spoilage: guaranteed depot intake schedules</li>
                <li><FaCheckCircle color="#34d399" /> Instant Escrow Payout on weigh-in via M-PESA & Bank transfer</li>
              </ul>
              <div className="hp-comp-footer hp-farmlink-footer">
                <span className="hp-text-green-light">FarmLink Aggregated Price</span>
                <span className="hp-farmlink-price">KSH64/kg</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="hp-footer">
        <div className="hp-footer-container">
          <div>
            <h3 className="hp-footer-title">Ready for the upcoming harvest cycle?</h3>
            <p className="hp-footer-sub">Join over 1,400 farmers securing high-volume contracts today.</p>
          </div>
          <Link to="/signup" className="hp-btn-footer">
            Join as Farmer <FaArrowRight size={14} />
          </Link>
        </div>
        <div className="hp-footer-bottom">
          <p>© 2026 FarmLink Agro Logistics Technologies Ltd. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}