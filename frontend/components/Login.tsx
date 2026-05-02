import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as THREE from "three";
import "../styles/Auth.css";
import api from "../src/api";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const mountRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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

    // Create animated blobs
    const createBlob = (color: number, position: [number, number, number]) => {
      const geometry = new THREE.IcosahedronGeometry(1, 4);
      const material = new THREE.MeshPhongMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.3,
        wireframe: false,
      });
      const blob = new THREE.Mesh(geometry, material);
      blob.position.set(...position);
      return blob;
    };

    const blob1 = createBlob(0x4f7dff, [-2.5, 1.5, 0]);
    const blob2 = createBlob(0x6b92ff, [2, -1.5, -1]);
    const blob3 = createBlob(0x764ba2, [0.5, 0.5, -2]);

    scene.add(blob1, blob2, blob3);

    // Lighting
    const light1 = new THREE.PointLight(0x4f7dff, 1, 100);
    light1.position.set(5, 5, 5);
    const light2 = new THREE.PointLight(0x6b92ff, 0.8, 100);
    light2.position.set(-5, -5, 5);
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);

    scene.add(light1, light2, ambientLight);

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      blob1.rotation.x += 0.003;
      blob1.rotation.y += 0.005;
      blob2.rotation.x -= 0.002;
      blob2.rotation.y -= 0.004;
      blob3.rotation.x += 0.004;
      blob3.rotation.y += 0.003;

      blob1.position.y += Math.sin(Date.now() * 0.001) * 0.01;
      blob2.position.x += Math.cos(Date.now() * 0.0008) * 0.01;
      blob3.position.z += Math.sin(Date.now() * 0.0012) * 0.01;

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

  const validateForm = () => {
    let isValid = true;
    const newErrors = { email: "", password: "" };

    if (!email) {
      newErrors.email = "Email is required";
      isValid = false;
    } else if (!validateEmail(email)) {
      newErrors.email = "Invalid email";
      isValid = false;
    }

    if (!password) {
      newErrors.password = "Password required";
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = "Min 6 characters";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // 1. Backend call
      const res = await api.post('/auth/login', { email, password });
      
      // 2. Token save karo (LocalStorage is common)
      localStorage.setItem('token', res.data.token);
      
      // 3. Optional: User data save karo
      if (res.data.user) {
        localStorage.setItem('user', JSON.stringify(res.data.user));
      }

      // 4. Redirect to Dashboard 🚀
      // Replace use karke history clean rakho taaki back karne par login na aaye
      navigate('/dashboard', { replace: true });
      
    } catch (err: any) {
      const serverMsg = err.response?.data?.message || 'Invalid credentials. Try again.';
      setErrors({ ...errors, email: serverMsg });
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

          <form onSubmit={handleLogin} className="auth-form">
            <div className="form-header">
              <h1>Welcome Back</h1>
              <p>Sign in to access your dashboard</p>
            </div>

            {/* EMAIL */}
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
            </div>

            {/* REMEMBER & FORGOT */}
            <div className="form-footer">
              <label className="checkbox">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>
              <a href="#" className="forgot-link">Forgot password?</a>
            </div>

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className={`submit-btn ${isLoading ? "loading" : ""}`}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner"></span>
                  Signing in...
                </>
              ) : (
                "Sign in"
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

            {/* SIGNUP LINK */}
            <p className="auth-switch">
              Don't have an account? <span onClick={() => navigate("/signup")}>Sign up</span>
            </p>
          </form>
        </div>

        {/* RIGHT SIDE - THREE.JS CANVAS */}
        <div className="auth-right">
          <div ref={mountRef} className="canvas-container"></div>
          
          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-icon">🔒</div>
              <h4>Bank-Level Security</h4>
              <p>Your data is encrypted and protected</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h4>Instant Access</h4>
              <p>Sign in and manage instantly</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h4>Real-time Analytics</h4>
              <p>Track your progress 24/7</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;