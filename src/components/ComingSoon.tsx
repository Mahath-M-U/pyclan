interface ComingSoonProps {
  area: 'gcp' | 'sap'
}

const CONTENT = {
  gcp: {
    eyebrow: 'Google Cloud',
    title: 'Explore cloud system design',
    lede: 'An interactive playground for Google Cloud building blocks is on the way.',
    points: [
      'Pick services such as load balancers, compute, storage and databases from a palette.',
      'Drag them onto a canvas and connect them into a system design.',
      'Send sample requests through it and watch the flow, retries and failures step by step.',
    ],
    nodes: ['Client', 'Load balancer', 'Compute', 'Database'],
  },
  sap: {
    eyebrow: 'SAP',
    title: 'Explore SAP business processes',
    lede: 'An interactive guide to how SAP systems fit together is on the way.',
    points: [
      'See the main modules and how documents move between them.',
      'Follow a sample order from sales to delivery to invoice.',
      'Try changes with practice data and see what each step does.',
    ],
    nodes: ['Sales order', 'Delivery', 'Billing', 'Accounting'],
  },
}

export function ComingSoon({ area }: ComingSoonProps) {
  const content = CONTENT[area]

  return (
    <article className="coming-soon" aria-labelledby="coming-soon-title">
      <header className="page-head">
        <div>
          <p className="eyebrow">
            {content.eyebrow} <span className="sidenav-badge">Soon</span>
          </p>
          <h1 id="coming-soon-title">{content.title}</h1>
          <p className="page-lede">{content.lede}</p>
        </div>
      </header>

      {/* A static preview of the planned canvas, clearly marked as a preview. */}
      <figure className="flow-preview" aria-label="Preview of the planned interactive canvas">
        <div className="flow-track">
          {content.nodes.map((node, index) => (
            <div className="flow-step" key={node}>
              <span className="flow-node" style={{ animationDelay: `${index * 400}ms` }}>
                {node}
              </span>
              {index < content.nodes.length - 1 && <span className="flow-edge" aria-hidden="true" />}
            </div>
          ))}
        </div>
        <figcaption>Preview only. The interactive version is being built.</figcaption>
      </figure>

      <h2 className="coming-soon-subhead">What you'll be able to do</h2>
      <ul className="coming-soon-list">
        {content.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>

      <a className="button button-primary" href="#/cheatsheet">
        Back to the Python cheat sheet
      </a>
    </article>
  )
}
