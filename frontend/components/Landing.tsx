import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Landing.css";

interface Feature {
  icon: string;
  title: string;
  description: string;
  color: string;
  delay: number;
}

interface Stat {
  value: string;
  label: string;
  icon: string;
  prefix?: string;
}

interface Testimonial {
  name: string;
  role: string;
  text: string;
  rating: number;
  avatar: string;
}

const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);
  const [activeFeature, setActiveFeature] = useState<number | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [hoveredStat, setHoveredStat] = useState<number | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [scrolled, setScrolled] = useState(false);
  const [activeStats, setActiveStats] = useState<boolean[]>([false, false, false]);
  const [visitedSections, setVisitedSections] = useState<Set<string>>(new Set());

  useEffect(() => {
    setIsVisible(true);

    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      const currentProgress = (window.scrollY / totalScroll) * 100;
      setScrollProgress(currentProgress);

      // Show scroll-to-top button
      setScrolled(window.scrollY > 300);

      // Track visited sections
      const sections = ["features", "testimonials", "cta"];
      sections.forEach((id) => {
        const element = document.getElementById(id);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top < window.innerHeight * 0.7) {
            setVisitedSections((prev) => new Set([...prev, id]));
          }
        }
      });

      // Animate stats when scrolled into view
      const statsElement = document.querySelector(".stats");
      if (statsElement) {
        const rect = statsElement.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.8) {
          setActiveStats([true, true, true]);
        }
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("scroll", handleScroll);
    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  const features: Feature[] = [
    {
      icon: "🤖",
      title: "AI Debt Strategy",
      description: "Personalized repayment plans using smart AI algorithms tailored to your financial profile.",
      color: "#4f7dff",
      delay: 0
    },
    {
      icon: "📊",
      title: "EMI Optimizer",
      description: "Optimize EMIs and reduce your interest burden with intelligent payment scheduling.",
      color: "#6b92ff",
      delay: 0.1
    },
    {
      icon: "💳",
      title: "Credit Growth",
      description: "Track and improve your credit score over time with actionable insights.",
      color: "#28a745",
      delay: 0.2
    },
    {
      icon: "📈",
      title: "Debt Analytics",
      description: "Visual dashboards showing your debt reduction progress in real-time.",
      color: "#34c759",
      delay: 0.3
    },
    {
      icon: "🎯",
      title: "Goal Tracking",
      description: "Set financial goals and track your journey to becoming debt-free.",
      color: "#4f7dff",
      delay: 0.4
    },
    {
      icon: "🔒",
      title: "Secure & Private",
      description: "Bank-level encryption ensures your financial data stays protected.",
      color: "#6b92ff",
      delay: 0.5
    }
  ];

  const stats: Stat[] = [
    { value: "5M", label: "Debt Optimized", icon: "💰", prefix: "₹" },
    { value: "250", label: "Happy Users", icon: "👥", prefix: "" },
    { value: "98", label: "Success Rate", icon: "📈", prefix: "" }
  ];

  const testimonials: Testimonial[] = [
    {
      name: "Priya Sharma",
      role: "Software Engineer",
      text: "Debtrix helped me save ₹45,000 in interest. The AI recommendations were incredibly accurate!",
      rating: 5,
      avatar: "P"
    },
    {
      name: "Rahul Verma",
      role: "Business Owner",
      text: "Became debt-free 18 months earlier than expected. This app is a game-changer!",
      rating: 5,
      avatar: "R"
    },
    {
      name: "Anita Patel",
      role: "Teacher",
      text: "The visualizations helped me understand my finances better than any other tool.",
      rating: 5,
      avatar: "A"
    }
  ];

  const benefits = [
    "No credit card required",
    "Free forever",
    "2-minute setup",
    "Bank-level security"
  ];

  const handleNavClick = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="landing">
      {/* Scroll Progress Bar */}
      <div className="scroll-progress">
        <div 
          className="scroll-progress-bar" 
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* NAVBAR */}
      <nav className={`navbar ${isVisible ? "show" : ""} ${scrolled ? "scrolled" : ""}`}>
        <div className="nav-container">
          <h2 className="logo">
            Debtrix
          </h2>
          <div className="nav-links">
            <a 
              href="#features" 
              className={`nav-link ${visitedSections.has("features") ? "visited" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("features");
              }}
            >
              Features
            </a>
            <a 
              href="#testimonials" 
              className={`nav-link ${visitedSections.has("testimonials") ? "visited" : ""}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("testimonials");
              }}
            >
              Reviews
            </a>
          </div>
          <div className="nav-actions">
            <button className="nav-btn secondary" onClick={() => navigate("/login")}>
              Login
            </button>
            <button className="nav-btn primary" onClick={() => navigate("/signup")}>
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-container">
          <div className={`hero-content ${isVisible ? "fade-in-up" : ""}`}>
            <div className="badge">
              <span className="badge-dot"></span>
              <span>Powered by AI</span>
            </div>
            
            <h1 className="hero-title">
              Smarter <span className="gradient-text">Debt</span> Management
              <br />
              with <span className="gradient-text">AI</span>
            </h1>
            
            <p className="hero-subtitle">
              AI-powered strategies to help you become debt-free 2x faster.
              Join 250+ users who've saved ₹5M+ in interest.
            </p>

            <div className="hero-benefits">
              {benefits.map((benefit, index) => (
                <div 
                  key={index} 
                  className="benefit-item" 
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <span className="check-icon">✓</span>
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <div className="hero-actions">
              <button
                className="primary-btn large pulse"
                onClick={() => navigate("/signup")}
              >
                Get Started Free
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
              <button
                className="secondary-btn large"
                onClick={() => handleNavClick("features")}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <path d="M10 8l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                Explore More
              </button>
            </div>
          </div>

          <div className={`hero-visual ${isVisible ? "fade-in-up-delay" : ""}`}>
            <div className="floating-card glass">
              <div className="card-header">
                <span className="status-indicator"></span>
                <span>Live Dashboard</span>
              </div>
              <div className="chart-container">
                <div className="chart-bars">
                  {[40, 70, 55, 85, 60, 95].map((height, i) => (
                    <div
                      key={i}
                      className="chart-bar"
                      style={{
                        height: `${height}%`,
                        animationDelay: `${i * 0.1}s`
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="card-footer">
                <div className="card-stat">
                  <span className="stat-value">₹12.4K</span>
                  <span className="stat-label">Interest Saved</span>
                </div>
                <div className="card-stat">
                  <span className="stat-value">14mo</span>
                  <span className="stat-label">To Freedom</span>
                </div>
              </div>
            </div>

            {/* Floating mini cards */}
            <div className="floating-mini mini-1">
              <div className="mini-card glass">
                <span className="mini-icon">📈</span>
                <span className="mini-text">+23% efficiency</span>
              </div>
            </div>
            <div className="floating-mini mini-2">
              <div className="mini-card glass">
                <span className="mini-icon">💰</span>
                <span className="mini-text">₹45K saved</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="stats">
        <div className="stats-container">
          {stats.map((stat, index) => (
            <div
              key={index}
              className={`stat-card glass ${activeStats[index] ? "active" : ""}`}
              onMouseEnter={() => setHoveredStat(index)}
              onMouseLeave={() => setHoveredStat(null)}
            >
              <div className="stat-icon">{stat.icon}</div>
              <h2 className="stat-value">
                {stat.prefix}{activeStats[index] ? stat.value : "0"}{!stat.prefix ? "%" : "+"}
              </h2>
              <p className="stat-label">{stat.label}</p>
              <div className="stat-glow"></div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="features">
        <div className="section-header">
          <h2 className="section-title">
            Why Choose <span className="gradient-text">Debtrix?</span>
          </h2>
          <p className="section-subtitle">
            Everything you need to crush your debt faster
          </p>
        </div>

        <div className="feature-grid">
          {features.map((feature, i) => (
            <div
              key={i}
              className={`feature-card glass ${activeFeature === i ? "active" : ""}`}
              style={{ animationDelay: `${feature.delay}s` }}
              onMouseEnter={() => setActiveFeature(i)}
              onMouseLeave={() => setActiveFeature(null)}
            >
              <div 
                className="feature-icon"
                style={{ 
                  backgroundColor: `${feature.color}15`,
                  color: feature.color
                }}
              >
                {feature.icon}
              </div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
              <div className="feature-arrow">→</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="how-it-works">
        <div className="section-header">
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">Get started in 3 simple steps</p>
        </div>

        <div className="steps-container">
          {[1, 2, 3].map((step, index) => (
            <div key={index}>
              <div className="step-card glass">
                <div className="step-number">{step}</div>
                <div className="step-content">
                  <h3>
                    {step === 1 && "Add Your Debts"}
                    {step === 2 && "AI Analysis"}
                    {step === 3 && "Track Progress"}
                  </h3>
                  <p>
                    {step === 1 && "Input your debts, interest rates, and monthly payments in 2 minutes."}
                    {step === 2 && "Our AI analyzes your debt profile and creates an optimized repayment strategy."}
                    {step === 3 && "Follow your personalized plan and watch your debt disappear faster."}
                  </p>
                </div>
              </div>
              {index < 2 && <div className="step-connector"></div>}
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="testimonials">
        <div className="section-header">
          <h2 className="section-title">What Our Users Say</h2>
          <p className="section-subtitle">
            Real stories from people achieving financial freedom
          </p>
        </div>

        <div className="testimonials-grid">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="testimonial-card glass">
              <div className="testimonial-rating">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <span key={i} className="star">⭐</span>
                ))}
              </div>
              <p className="testimonial-text">"{testimonial.text}"</p>
              <div className="testimonial-author">
                <div className="author-avatar">
                  {testimonial.avatar}
                </div>
                <div className="author-info">
                  <div className="author-name">{testimonial.name}</div>
                  <div className="author-role">{testimonial.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA SECTION */}
      <section id="cta" className="cta">
        <div className="cta-container">
          <div className="cta-badge">
            <span className="cta-badge-dot"></span>
            <span>Start Your Journey</span>
          </div>
          <h2 className="cta-title">
            Ready to Take Control of Your <span className="gradient-text">Finances?</span>
          </h2>
          <p className="cta-subtitle">
            Join thousands of users who are already on their path to financial freedom
          </p>
          <button
            className="primary-btn huge"
            onClick={() => navigate("/signup")}
          >
            Get Started Today
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
          <p className="cta-note">No credit card required • Free forever • Join 250+ users</p>
        </div>
      </section>

      {/* Scroll to Top Button */}
      <button
        className={`scroll-to-top glass ${scrolled ? "show" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll to top"
      >
        ↑
      </button>
    </div>
  );
};

export default Landing;