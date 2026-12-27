
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Plot from 'react-plotly.js';
import {
  Activity, ArrowDownToLine, ArrowRight, CheckCircle2,
  CircleHelp, Clock3, Cpu, FileImage, Gauge, ImagePlus,
  Layers3, ScanLine, ShieldCheck, Sparkles, UploadCloud, X
} from 'lucide-react';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const modes = [
  { id: 'Fast', steps: '10 optimization steps', detail: 'Quick preview', icon: Gauge },
  { id: 'Balanced', steps: '30 optimization steps', detail: 'Recommended', icon: Activity },
  { id: 'Quality', steps: '60 optimization steps', detail: 'More refinement', icon: Sparkles },
];

function App() {
  const [activeTab, setActiveTab] = useState('workspace');
  const [mode, setMode] = useState('Balanced');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [validation, setValidation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [apiOnline, setApiOnline] = useState(false);
  const [expandedImage, setExpandedImage] = useState(null);

  const inputRef = useRef(null);

  useEffect(() => {
    fetch(`${API}/api/health`)
      .then(r => setApiOnline(r.ok))
      .catch(() => setApiOnline(false));
  }, []);

  useEffect(() => {
    if (activeTab === 'validation' && !validation) {
      fetch(`${API}/api/validation`)
        .then(r => {
          if (!r.ok) throw new Error('Validation plot unavailable.');
          return r.json();
        })
        .then(data => setValidation(data.image))
        .catch(e => setError(e.message));
    }
  }, [activeTab, validation]);

  useEffect(() => {
    if (!expandedImage) return;

    const handleEscape = event => {
      if (event.key === 'Escape') setExpandedImage(null);
    };

    window.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [expandedImage]);

  const chooseFile = selected => {
    if (!selected) return;

    if (!selected.type.startsWith('image/')) {
      setError('Choose a valid image file.');
      return;
    }

    if (selected.size > 12 * 1024 * 1024) {
      setError('Please choose an image smaller than 12 MB.');
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setResult(null);
    setError('');
  };

  const onDrop = event => {
    event.preventDefault();
    chooseFile(event.dataTransfer.files?.[0]);
  };

  const run = async () => {
    if (!file) {
      setError('Upload an RGB image before starting reconstruction.');
      return;
    }

    setBusy(true);
    setError('');
    setResult(null);

    const body = new FormData();
    body.append('file', file);
    body.append('mode', mode);

    try {
      const response = await fetch(`${API}/api/process`, {
        method: 'POST',
        body
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Processing could not be completed.');
      }

      setResult(data);
    } catch (e) {
      setError(e.message || 'Could not connect to the processing service.');
    } finally {
      setBusy(false);
    }
  };

  const downloadImage = (base64, name) => {
    const a = document.createElement('a');
    a.href = `data:image/png;base64,${base64}`;
    a.download = name;
    a.click();
  };

  const metrics = result?.metrics;

  const pointTrace = useMemo(() => result ? [{
    type: 'scatter3d',
    mode: 'markers',
    x: result.point_cloud.x,
    y: result.point_cloud.y,
    z: result.point_cloud.z,
    marker: {
      size: 2,
      color: result.point_cloud.color,
      opacity: 0.85
    },
    hoverinfo: 'skip'
  }] : [], [result]);

  return (
    <div className="app-shell">

      <header className="topbar">
        <a className="brand" href="#top"
          onClick={() => setActiveTab('workspace')}>
          <span className="brand-mark">
            <Layers3 size={21} />
          </span>
          <span>
            <strong>DEPTHVISION</strong>
            <small>HYBRID DEPTH UPSAMPLING</small>
          </span>
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            className={activeTab === 'workspace' ? 'nav-link active' : 'nav-link'}
            onClick={() => {
              setActiveTab('workspace');
              setError('');
            }}>
            Workspace
          </button>

          <button
            className={activeTab === 'validation' ? 'nav-link active' : 'nav-link'}
            onClick={() => {
              setActiveTab('validation');
              setError('');
            }}>
            Validation &amp; research
          </button>
        </nav>
      </header>

      <main id="top">

        <section className="hero">
          <div className="eyebrow">
            <span className="eyebrow-line"></span>
            COMPUTER VISION RESEARCH
          </div>

          <h1>
            Reconstruct depth.<br />
            <span>Preserve every edge.</span>
          </h1>

          <p className="hero-copy">
            An edge-aware depth refinement framework combining guided
            filtering, test-time optimization and trust-based adaptive fusion.
          </p>

          <div className="hero-tags">
            <span><ScanLine size={15} /> MiDaS estimation</span>
            <span><Layers3 size={15} /> Guided refinement</span>
            <span><ShieldCheck size={15} /> Trust-based fusion</span>
          </div>
        </section>

        {activeTab === 'workspace' ? (
          <>
            <section className="workspace-grid">

              <div className="panel upload-panel">
                <div className="section-heading">
                  <div>
                    <span className="step-label">STEP 01</span>
                    <h2>Upload an RGB image</h2>
                    <p>Choose a photo to estimate and refine its depth map.</p>
                  </div>
                  <span className="heading-icon">
                    <ImagePlus size={20} />
                  </span>
                </div>

                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/bmp"
                  hidden
                  onChange={e => chooseFile(e.target.files?.[0])}
                />

                <div
                  className={`dropzone ${preview ? 'has-preview' : ''}`}
                  onDragOver={e => e.preventDefault()}
                  onDrop={onDrop}
                  onClick={() => inputRef.current?.click()}
                  role="button"
                  tabIndex="0"
                  onKeyDown={e =>
                    e.key === 'Enter' && inputRef.current?.click()
                  }>

                  {preview ? (
                    <>
                      <img
                        src={preview}
                        alt="Selected RGB input"
                        className="input-preview"
                      />

                      <div className="preview-overlay">
                        <span>
                          <CheckCircle2 size={16} />
                          Image selected
                        </span>

                        <button onClick={e => {
                          e.stopPropagation();
                          setFile(null);
                          setPreview('');
                          setResult(null);
                        }}>
                          Change image
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="drop-content">
                      <span className="upload-icon">
                        <UploadCloud size={27} />
                      </span>
                      <strong>Drop your image here</strong>
                      <span>or <b>browse files</b></span>
                      <small>JPG, PNG, WEBP or BMP · up to 12 MB</small>
                    </div>
                  )}
                </div>

                <div className="upload-foot">
                  <span><FileImage size={15} /> RGB image input</span>
                  <span>Recommended: landscape or indoor scene</span>
                </div>
              </div>

              <div className="panel settings-panel">
                <div className="section-heading">
                  <div>
                    <span className="step-label">STEP 02</span>
                    <h2>Processing settings</h2>
                    <p>Set the test-time optimization budget.</p>
                  </div>
                  <span className="heading-icon">
                    <Cpu size={20} />
                  </span>
                </div>

                <div className="mode-list">
                  {modes.map(({ id, steps, detail, icon: Icon }) => (
                    <button
                      key={id}
                      className={`mode-option ${mode === id ? 'selected' : ''}`}
                      onClick={() => setMode(id)}>

                      <span className="mode-icon">
                        <Icon size={18} />
                      </span>

                      <span className="mode-copy">
                        <strong>{id}</strong>
                        <small>{steps}</small>
                      </span>

                      <span className="mode-detail">{detail}</span>
                      <span className="radio-mark"></span>
                    </button>
                  ))}
                </div>

                <div className="pipeline-note">
                  <ShieldCheck size={17} />
                  <span>
                    <strong>Hybrid pipeline</strong>
                    <small>
                      Guided filter + TTO residual refinement + adaptive trust fusion
                    </small>
                  </span>
                </div>

                <button
                  className="primary-button"
                  onClick={run}
                  disabled={busy || !apiOnline}>
                  {busy ? (
                    <>
                      <span className="spinner"></span>
                      Processing image...
                    </>
                  ) : (
                    <>
                      Start depth reconstruction
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

                {!apiOnline && (
                  <p className="offline-note">
                    Start the FastAPI backend to enable image processing.
                  </p>
                )}
              </div>
            </section>

            {error && (
              <div className="alert">
                <CircleHelp size={17} />
                <span>{error}</span>
                <button onClick={() => setError('')} aria-label="Dismiss">
                  <X size={16} />
                </button>
              </div>
            )}

            <section className="results-section">
              <div className="results-title">
                <div>
                  <span className="step-label">STEP 03</span>
                  <h2>Reconstruction results</h2>
                  <p>
                    {result
                      ? 'Your image has been processed. Review the generated visualizations below.'
                      : 'Generated depth, confidence and edge-alignment visualizations will appear here.'}
                  </p>
                </div>

                {result && (
                  <span className="complete-pill">
                    <CheckCircle2 size={15} />
                    Processing complete
                  </span>
                )}
              </div>

              <div className="result-grid">

                <ResultCard
                  title="High-resolution depth"
                  subtitle="Colorized depth estimation"
                  image={result?.depth_image}
                  empty="Depth output will appear here"
                  onDownload={() => downloadImage(result.depth_image, 'depth-map.png')}
                  onExpand={() => setExpandedImage({
                    src: `data:image/png;base64,${result.depth_image}`,
                    title: 'High-resolution depth'
                  })}
                />

                <ResultCard
                  title="Trust map"
                  subtitle="Adaptive fusion confidence"
                  image={result?.trust_image}
                  empty="Trust map will appear here"
                  onDownload={() => downloadImage(result.trust_image, 'trust-map.png')}
                  onExpand={() => setExpandedImage({
                    src: `data:image/png;base64,${result.trust_image}`,
                    title: 'Trust map'
                  })}
                />

                <ResultCard
                  title="Edge-aligned kernels"
                  subtitle="Kernel ellipse visualization"
                  image={result?.kernel_image}
                  empty="Kernel visualization will appear here"
                  onDownload={() => downloadImage(result.kernel_image, 'kernel-ellipses.png')}
                  onExpand={() => setExpandedImage({
                    src: `data:image/png;base64,${result.kernel_image}`,
                    title: 'Edge-aligned kernels'
                  })}
                />

              </div>

              <div className="lower-grid">

                <div className="panel point-panel">
                  <div className="card-heading">
                    <div>
                      <h3>3D depth point cloud</h3>
                      <p>Interactive spatial view of the reconstructed depth.</p>
                    </div>
                    <span className="mini-icon">
                      <Activity size={18} />
                    </span>
                  </div>

                  {result ? (
                    <Plot
                      data={pointTrace}
                      layout={{
                        autosize: true,
                        height: 420,
                        margin: { l: 0, r: 0, t: 8, b: 0 },
                        paper_bgcolor: 'rgba(0,0,0,0)',
                        plot_bgcolor: 'rgba(0,0,0,0)',
                        scene: {
                          xaxis: { title: 'X', color: '#718096', gridcolor: '#e8edf4' },
                          yaxis: { title: 'Y', color: '#718096', gridcolor: '#e8edf4' },
                          zaxis: { title: 'Depth', color: '#718096', gridcolor: '#e8edf4' },
                          bgcolor: 'rgba(0,0,0,0)'
                        },
                        font: {
                          family: 'DM Sans',
                          color: '#526176'
                        }
                      }}
                      config={{
                        responsive: true,
                        displaylogo: false
                      }}
                      style={{ width: '100%' }}
                    />
                  ) : (
                    <div className="plot-placeholder">
                      <span className="plot-symbol">
                        <Activity size={25} />
                      </span>
                      <strong>3D visualization</strong>
                      <small>Run reconstruction to explore the point cloud.</small>
                    </div>
                  )}
                </div>

                <div className="panel metrics-panel">
                  <div className="card-heading">
                    <div>
                      <h3>Processing metrics</h3>
                      <p>Runtime and confidence summary.</p>
                    </div>
                    <span className="mini-icon">
                      <Gauge size={18} />
                    </span>
                  </div>

                  {metrics ? (
                    <div className="metric-list">
                      <Metric
                        label="Processing time"
                        value={`${metrics.processing_time_ms} ms`}
                        icon={<Clock3 size={17} />}
                      />
                      <Metric
                        label="Average trust"
                        value={`${metrics.average_trust_percent}%`}
                        icon={<ShieldCheck size={17} />}
                      />
                      <Metric
                        label="High-trust pixels"
                        value={metrics.high_trust_pixels.toLocaleString()}
                        icon={<ScanLine size={17} />}
                      />
                      <Metric
                        label="Optimization steps"
                        value={metrics.optimization_steps}
                        icon={<Cpu size={17} />}
                      />

                      <div className="metric-foot">
                        Input processed at {metrics.image_width} × {metrics.image_height} · {metrics.mode} mode
                      </div>
                    </div>
                  ) : (
                    <div className="metrics-empty">
                      <Activity size={23} />
                      <strong>Awaiting input</strong>
                      <small>Metrics will be calculated after processing.</small>
                    </div>
                  )}
                </div>
              </div>

              {result && (
                <p className="research-note">{result.notice}</p>
              )}
            </section>

          </>
        ) : (
          <ValidationPage image={validation} />
        )}

      </main>

      <footer>
        <div className="footer-brand">
          <span className="brand-mark small">
            <Layers3 size={16} />
          </span>
          <strong>DEPTHVISION</strong>
        </div>
        <span>Hybrid Edge-Aware Depth Upsampling · Research prototype</span>
      </footer>

      {expandedImage && (
        <div
          className="image-modal-backdrop"
          onClick={() => setExpandedImage(null)}>

          <div
            className="image-modal"
            role="dialog"
            aria-modal="true"
            aria-label={expandedImage.title}
            onClick={e => e.stopPropagation()}>

            <div className="image-modal-header">
              <div>
                <strong>{expandedImage.title}</strong>
                <small>Full-resolution image preview</small>
              </div>

              <button
                className="image-modal-close"
                onClick={() => setExpandedImage(null)}
                aria-label="Close image preview">
                <X size={21} />
              </button>
            </div>

            <div className="image-modal-content">
              <img
                src={expandedImage.src}
                alt={expandedImage.title}
              />
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

function ResultCard({ title, subtitle, image, empty, onDownload, onExpand }) {
  return (
    <article className="result-card">
      <div className="result-card-head">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>

        {image && (
          <button
            className="icon-button"
            onClick={onDownload}
            title="Download full-resolution image">
            <ArrowDownToLine size={17} />
          </button>
        )}
      </div>

      <div className="result-image">
        {image ? (
          <img
            src={`data:image/png;base64,${image}`}
            alt={title}
            onClick={onExpand}
            title="Click to view full image"
          />
        ) : (
          <div className="result-empty">
            <span><ImagePlus size={22} /></span>
            <small>{empty}</small>
          </div>
        )}
      </div>
    </article>
  );
}

function Metric({ label, value, icon }) {
  return (
    <div className="metric-row">
      <span className="metric-icon">{icon}</span>
      <span className="metric-label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ValidationPage({ image }) {
  return (
    <section className="validation-page">

      <div className="validation-intro">
        <span className="step-label">MODEL EVALUATION</span>
        <h2>Validation &amp; research</h2>
        <p>
          Explore the project's trust-map validation and the processing
          stages used in the hybrid reconstruction pipeline.
        </p>
      </div>

      <div className="panel validation-panel">
        <div className="card-heading">
          <div>
            <h3>Trust-map validation</h3>
            <p>Sparsification curve · Mean Absolute Error by trust-confidence bin</p>
          </div>
          <span className="mini-icon">
            <Activity size={18} />
          </span>
        </div>

        {image ? (
          <img
            className="validation-image"
            src={`data:image/png;base64,${image}`}
            alt="Trust map validation sparsification curve"
          />
        ) : (
          <div className="validation-loading">
            Loading validation plot...
          </div>
        )}

        <p className="chart-caption">
          The supplied evaluation plot groups pixels by trust score and
          displays the mean absolute depth error for each confidence interval.
          Interpret the curve as the recorded validation result for this
          project, not as a universal guarantee of confidence calibration.
        </p>
      </div>

      <div className="method-grid">
        <MethodCard
          icon={<ScanLine size={20} />}
          title="1. Monocular depth estimation"
          text="MiDaS Small estimates an initial dense depth map from the uploaded RGB image."
        />

        <MethodCard
          icon={<Layers3 size={20} />}
          title="2. Guided filtering"
          text="RGB guidance supports spatial refinement and helps fill sparse depth measurements."
        />

        <MethodCard
          icon={<Cpu size={20} />}
          title="3. Test-time optimization"
          text="A per-image residual is optimized to encourage depth consistency and edge alignment."
        />

        <MethodCard
          icon={<ShieldCheck size={20} />}
          title="4. Adaptive fusion"
          text="An RGB-gradient trust map blends the optimized output with the guided-filter result."
        />
      </div>

      <div className="research-disclaimer">
        <ShieldCheck size={18} />
        <p>
          <strong>Research prototype</strong>
          <br />
          The depth map is estimated and refined from image cues. It should
          not be treated as ground-truth measurement or used as the sole
          input for safety-critical decisions.
        </p>
      </div>

    </section>
  );
}

function MethodCard({ icon, title, text }) {
  return (
    <article className="panel method-card">
      <span className="method-icon">{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

createRoot(document.getElementById('root')).render(<App />);
