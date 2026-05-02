import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import "../styles/Auth.css";
import api from "../src/api";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  agreeTerms: boolean;
}

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const mountRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    agreeTerms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);

  useEffect(() => {
    if (!mountRef.current) return;

    // Three.js Scene Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.setClearColor(0x000000, 0);
    mountRef.current.appendChild(renderer.domElement);

    camera.position.z = 5;

    // Create animated particles
    const particleCount = 30;
    const particles = new THREE.Group();

    for (let i = 0; i < particleCount; i++) {
      const geometry = new THREE.SphereGeometry(Math.random() * 0.1 + 0.05, 8, 8);
      const material = new THREE.MeshPhongMaterial({
        color: Math.random() > 0.5 ? 0x4f7dff : 0x6b92ff,
        emissive: Math.random() > 0.5 ? 0x4f7dff : 0x6b92ff,
        emissiveIntensity: 0.5,
      });
      const particle = new THREE.Mesh(geometry, material);

      particle.position.set(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 5
      );

      particle.userData = {
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02
        ),
      };

      particles.add(particle);
    }

    scene.add(particles);

    // Create torus knot
    const geometry = new THREE.TorusKnotGeometry(1, 0.4, 100, 16);
    const material = new THREE.MeshPhongMaterial({
      color: 0x764ba2,
      emissive: 0x4f7dff,
      emissiveIntensity: 0.2,
      wireframe: true,
    });
    const torusKnot = new THREE.Mesh(geometry, material);
    torusKnot.position.z = -2;
    scene.add(torusKnot);

    // Lighting
    const light1 = new THREE.PointLight(0x4f7dff, 1, 100);
    light1.position.set(5, 5, 5);
    const light2 = new THREE.PointLight(0x6b92ff, 0.8, 100);
    light2.position.set(-5, -5, 5);
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);

    scene.add(light1, light2, ambientLight);

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      particles.children.forEach((particle: THREE.Object3D) => {
        if (particle instanceof THREE.Mesh) {
          const userData = particle.userData as any;
          particle.position.add(userData.velocity);

          // Wrap around
          if (particle.position.length() > 8) {
            particle.position.multiplyScalar(-0.9);
          }

          particle.rotation.x += 0.01;
          particle.rotation.y += 0.01;
        }
      });

      torusKnot.rotation.x += 0.003;
      torusKnot.rotation.y += 0.005;

      renderer.render(scene, camera);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      if (!mountRef.current) return;
      const width = mountRef.current.clientWidth;
      const height = mountRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationId);
      renderer.dispose();
      mountRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  const validateEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  const calculatePasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[!@#$%^&*]/.test(password)) strength++;
    return strength;
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name required";
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = "Last name required";
    }

    if (!formData.email) {
      newErrors.email = "Email required";
    } else if (!validateEmail(formData.email)) {
      newErrors.email = "Invalid email";
    }

    if (!formData.password) {
      newErrors.password = "Password required";
    } else if (formData.password.length < 8) {
      newErrors.password = "Min 8 characters";
    } else if (calculatePasswordStrength(formData.password) < 2) {
      newErrors.password = "Password too weak";
    }

    if (!formData.agreeTerms) {
      newErrors.agreeTerms = "Accept terms";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));

    if (name === "password") {
      setPasswordStrength(calculatePasswordStrength(value));
    }

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const payload = {
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        password: formData.password
      };
      const res = await api.post('/auth/register', payload);
      localStorage.setItem('token', res.data.token);
      navigate('/dashboard');
      window.location.reload();
    } catch (err: any) {
      setErrors({ ...errors, email: err.response?.data?.message || 'Signup failed' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        {/* LEFT SIDE - FORM */}
        <div className="auth-left">
          <div className="auth-header">
            <div className="auth-logo" onClick={() => navigate("/")}>
              <span className="logo-text">Debtrix</span>
            </div>
            <button className="back-home-btn" onClick={() => navigate("/")}>
              ← Back
            </button>
          </div>

          <form onSubmit={handleSignup} className="auth-form">
            <div className="form-header">
              <h1>Create a free account</h1>
            </div>

            {/* FIRST & LAST NAME */}
            <div className="form-row">
              <div className="form-group">
                <label>First name</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    name="firstName"
                    placeholder="John"
                    value={formData.firstName}
                    onChange={handleChange}
                    className={errors.firstName ? "error" : ""}
                  />
                </div>
                {errors.firstName && <span className="error-text">{errors.firstName}</span>}
              </div>

              <div className="form-group">
                <label>Last name</label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    name="lastName"
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={handleChange}
                    className={errors.lastName ? "error" : ""}
                  />
                </div>
                {errors.lastName && <span className="error-text">{errors.lastName}</span>}
              </div>
            </div>

            {/* EMAIL */}
            <div className="form-group">
              <label>Email</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  className={errors.email ? "error" : ""}
                />
                <span className="input-icon">✉️</span>
              </div>
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            {/* PASSWORD */}
            <div className="form-group">
              <label>Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className={errors.password ? "error" : ""}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "👁️" : "👁️‍🗨️"}
                </button>
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}

              {/* PASSWORD STRENGTH */}
              {formData.password && (
                <div className="password-strength">
                  <div className="strength-bars">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`strength-bar ${i <= passwordStrength ? "active" : ""}`}
                      ></div>
                    ))}
                  </div>
                  <span className={`strength-text strength-${passwordStrength}`}>
                    {passwordStrength === 0 && "Weak"}
                    {passwordStrength === 1 && "Fair"}
                    {passwordStrength === 2 && "Good"}
                    {passwordStrength === 3 && "Strong"}
                    {passwordStrength === 4 && "Very Strong"}
                  </span>
                </div>
              )}

              {/* PASSWORD REQUIREMENTS */}
              <div className="password-requirements">
                <div className={`requirement ${formData.password.length >= 8 ? "met" : ""}`}>
                  At least 8 characters
                </div>
                <div className={`requirement ${/[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password) ? "met" : ""}`}>
                  Upper and lowercase letters
                </div>
                <div className={`requirement ${/\d/.test(formData.password) ? "met" : ""}`}>
                  Numbers or symbols
                </div>
              </div>
            </div>

            {/* TERMS */}
            <label className="checkbox">
              <input
                type="checkbox"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
              />
              <span>I agree to the <a href="#">Terms of Services</a> and <a href="#">Privacy Policy</a></span>
            </label>
            {errors.agreeTerms && <span className="error-text">{errors.agreeTerms}</span>}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className={`submit-btn ${isLoading ? "loading" : ""}`}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner"></span>
                  Creating account...
                </>
              ) : (
                "Sign up"
              )}
            </button>

            {/* DIVIDER */}
            <div className="divider">OR</div>

            {/* GOOGLE BUTTON */}
            <button type="button" className="google-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>

            {/* LOGIN LINK */}
            <p className="auth-switch">
              Already have an account? <span onClick={() => navigate("/login")}>Sign in</span>
            </p>
          </form>
        </div>

        {/* RIGHT SIDE - THREE.JS CANVAS */}
        <div className="auth-right">
          <div ref={mountRef} className="canvas-container"></div>
          
          <div className="benefit-cards">
            <div className="benefit-card">
              <div className="benefit-icon">✨</div>
              <h4>Smart Optimization</h4>
              <p>AI-powered debt management strategies</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">📈</div>
              <h4>Track Progress</h4>
              <p>Real-time insights & analytics</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">🚀</div>
              <h4>Get Debt-Free</h4>
              <p>Achieve financial freedom faster</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;