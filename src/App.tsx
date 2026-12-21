import './App.css'

const learningSteps = [
  {
    number: '01',
    icon: '⌘',
    title: 'Start with the basics',
    description:
      'Get comfortable with variables, strings, and the building blocks of Python.',
    color: 'mint',
  },
  {
    number: '02',
    icon: '↗',
    title: 'Practice as you go',
    description:
      'Turn new ideas into little programs with friendly, hands-on exercises.',
    color: 'peach',
  },
  {
    number: '03',
    icon: '✳',
    title: 'Make it your own',
    description:
      'Bring what you learn together and start creating things that feel like yours.',
    color: 'lavender',
  },
]

function App() {
  return (
    <div className="page-shell">
      <header className="site-header">
        <a className="brand" href="#" aria-label="PyClan home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>pyclan</span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#about">About PyClan</a>
        </nav>

        <a className="header-link" href="#start-learning">
          Get started <span aria-hidden="true">↗</span>
        </a>
      </header>

      <main>
        <section className="hero" id="about">
          <div className="hero-copy">
            <p className="eyebrow"><span /> YOUR PYTHON JOURNEY STARTS HERE</p>
            <h1>
              Learn Python.
              <br />
              <span>Find your people.</span>
            </h1>
            <p className="hero-description">
              A welcoming place to learn Python, one small win at a time.
              No experience needed—just bring your curiosity.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#start-learning">
                Start learning <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href="#how-it-works">
                Take a look around <span aria-hidden="true">↓</span>
              </a>
            </div>
            <div className="hero-note">
              <div className="avatar-stack" aria-hidden="true">
                <span>🐍</span>
                <span>✳</span>
                <span>Py</span>
              </div>
              <p>
                Made for curious beginners
                <br />
                <span>Learn at your own pace</span>
              </p>
            </div>
          </div>

          <div className="hero-art" aria-label="A preview of a Python lesson">
            <div className="art-sun" />
            <div className="floating-note note-top">
              <span className="note-icon">✦</span>
              <span>Little steps add up</span>
            </div>
            <div className="code-window">
              <div className="window-bar">
                <div className="window-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <span>your_first_program.py</span>
                <span className="window-menu" aria-hidden="true">···</span>
              </div>
              <div className="code-content">
                <div className="code-line"><span className="line-number">1</span><span className="comment"># say hello to Python</span></div>
                <div className="code-line"><span className="line-number">2</span><span>&nbsp;</span></div>
                <div className="code-line"><span className="line-number">3</span><span><span className="keyword">name</span> = <span className="string">"friend"</span></span></div>
                <div className="code-line"><span className="line-number">4</span><span><span className="function">print</span>(<span className="string">f"Hello, {'{'}name{'}'}!"</span>)</span></div>
              </div>
              <div className="code-output">
                <span className="output-prompt">▶</span>
                <span>Hello, friend!</span>
                <span className="cursor" aria-hidden="true" />
              </div>
            </div>
            <div className="floating-note note-bottom">
              <span className="sparkle" aria-hidden="true">✳</span>
              <span>It starts with one line.</span>
            </div>
            <div className="art-doodle" aria-hidden="true">⌁</div>
          </div>
        </section>

        <section className="learning-section" id="how-it-works">
          <div className="section-heading">
            <p className="eyebrow">A GOOD PLACE TO BEGIN</p>
            <h2>Python, without the pressure.</h2>
            <p>
              Learning something new should feel exciting, not overwhelming.
              We’ll help you find your footing.
            </p>
          </div>
          <div className="learning-grid">
            {learningSteps.map((step) => (
              <article className="learning-card" key={step.number}>
                <div className={`card-icon ${step.color}`} aria-hidden="true">
                  {step.icon}
                </div>
                <span className="card-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="closing-cta" id="start-learning">
          <div className="cta-mark" aria-hidden="true">Py</div>
          <div>
            <p className="eyebrow">YOUR NEXT CHAPTER</p>
            <h2>Curious about Python? Start here.</h2>
            <p>Take your first step. We’ll be right here when you do.</p>
          </div>
          <a className="button button-light" href="#how-it-works">
            Explore the basics <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#" aria-label="PyClan home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>pyclan</span>
        </a>
        <p>A little Python. A lot of possibility.</p>
        <span className="footer-note">Made for the curious <span aria-hidden="true">✳</span></span>
      </footer>
    </div>
  )
}

export default App
