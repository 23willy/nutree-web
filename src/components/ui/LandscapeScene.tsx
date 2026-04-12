'use client';

import React from 'react';

const layersData = [
    { className: 'layer-6', speed: '120s', size: '222px', zIndex: 1, image: '6', blur: 2.0 },
    { className: 'layer-5', speed: '95s',  size: '311px', zIndex: 1, image: '5', blur: 1.5 },
    { className: 'layer-4', speed: '75s',  size: '468px', zIndex: 1, image: '4', blur: 1.0 },
    { className: 'layer-3', speed: '55s',  size: '158px', zIndex: 3, image: '3', blur: 0.5 },
    { className: 'layer-2', speed: '30s',  size: '145px', zIndex: 4, image: '2', blur: 0.0 },
    { className: 'layer-1', speed: '20s',  size: '136px', zIndex: 5, image: '1', blur: 1.5 },
];

const STYLES = `
  @keyframes parallax_fg {
    0%   { background-position: 2765px 100%; }
    100% { background-position: 550px 100%; }
  }
  @keyframes parallax_bike {
    0%   { background-position: -300px 100%; }
    100% { background-position: 2000px 100%; }
  }
  .hero-container {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: linear-gradient(180deg, #0d1117 0%, #161b2e 40%, #1e2a45 70%, #2a3a5c 100%);
  }
  .hero-content {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    text-align: center;
    padding: 1rem;
  }
  .hero-title {
    font-size: 2.25rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: -0.02em;
    text-shadow: 0 2px 16px rgba(0,0,0,0.6);
  }
  .hero-subtitle {
    font-size: 1rem;
    color: rgba(255,255,255,0.65);
    text-shadow: 0 1px 8px rgba(0,0,0,0.5);
  }
  .parallax-layer {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    background-repeat: repeat-x;
  }
  .layer-1 { height: 136px; }
  .layer-2 { height: 145px; }
  .layer-3 { height: 158px; }
  .layer-4 { height: 468px; }
  .layer-5 { height: 311px; }
  .layer-6 { height: 222px; }
  .bike-1, .bike-2 { height: 75px; }
  ${layersData.map(layer => `
    .${layer.className} {
      background-image: url(/parallax/${layer.image}.png);
      animation-name: parallax_fg;
      animation-duration: ${layer.speed};
      animation-timing-function: linear;
      animation-iteration-count: infinite;
      background-size: auto ${layer.size};
      z-index: ${layer.zIndex};
      filter: hue-rotate(240deg) saturate(1.2) url(#mb-${layer.className});
    }
  `).join('')}
`;

const LandscapeScene = ({ title = '', subtitle = '' }) => {
    return (
        <section
            className="hero-container"
            aria-label="An animated parallax landscape of mountains and cyclists."
        >
            <style dangerouslySetInnerHTML={{ __html: STYLES }} />

            {/* SVG filter definitions — one per layer with blur scaled to speed */}
            <svg width="0" height="0" style={{ position: 'absolute' }}>
                <defs>
                    {layersData.map(layer => (
                        <filter key={layer.className} id={`mb-${layer.className}`}>
                            <feGaussianBlur stdDeviation={`${layer.blur} 0`} />
                        </filter>
                    ))}
                </defs>
            </svg>

            {layersData.map(layer => (
                <div
                    key={layer.className}
                    className={`parallax-layer ${layer.className}`}
                />
            ))}

            <div className="hero-content">
                <h1 className="hero-title">{title}</h1>
                <p className="hero-subtitle">{subtitle}</p>
            </div>
        </section>
    );
};

export default React.memo(LandscapeScene);
