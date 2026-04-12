import React, { useMemo } from 'react';

const layersData = [
    { className: 'ls-layer-6', speed: '120s', size: '222px', zIndex: 1,  image: '6' },
    { className: 'ls-layer-5', speed: '95s',  size: '311px', zIndex: 1,  image: '5' },
    { className: 'ls-layer-4', speed: '75s',  size: '468px', zIndex: 1,  image: '4' },
    { className: 'ls-bike-1',  speed: '10s',  size: '75px',  zIndex: 2,  image: 'bike', animation: 'ls_parallax_bike', bottom: '100px', noRepeat: true },
    { className: 'ls-bike-2',  speed: '15s',  size: '75px',  zIndex: 2,  image: 'bike', animation: 'ls_parallax_bike', bottom: '100px', noRepeat: true },
    { className: 'ls-layer-3', speed: '55s',  size: '158px', zIndex: 30, image: '3' },
    { className: 'ls-layer-2', speed: '30s',  size: '145px', zIndex: 40, image: '2' },
    { className: 'ls-layer-1', speed: '20s',  size: '136px', zIndex: 50, image: '1' },
];

const BASE_STYLES = `
  .ls-hero-container {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .ls-parallax-layer {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    background-repeat: repeat-x;
    animation-name: ls_parallax_scroll;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
    filter: hue-rotate(240deg) saturate(1.3);
  }

  @keyframes ls_parallax_scroll {
    from { background-position: 0 bottom; }
    to   { background-position: 10000px bottom; }
  }

  @keyframes ls_parallax_bike {
    from { background-position: -100px bottom; }
    to   { background-position: 110% bottom; }
  }
`;

const MountainVistaParallax = () => {
    const dynamicStyles = useMemo(() => {
        return layersData
            .map(layer => {
                const sizeNum = parseInt(layer.size);
                const url = `https://s3-us-west-2.amazonaws.com/s.cdpn.io/24650/${layer.image}.png`;
                return `
          .${layer.className} {
            background-image: url(${url});
            animation-duration: ${layer.speed};
            background-size: auto ${layer.size};
            height: ${layer.noRepeat ? layer.size : `${sizeNum * 1.1}px`};
            z-index: ${layer.zIndex};
            ${layer.animation ? `animation-name: ${layer.animation};` : ''}
            ${layer.bottom ? `bottom: ${layer.bottom};` : ''}
            ${layer.noRepeat ? 'background-repeat: no-repeat;' : ''}
          }
        `;
            })
            .join('\n');
    }, []);

    return (
        <section
            className="ls-hero-container"
            aria-label="An animated parallax landscape of mountains."
        >
            <style>{BASE_STYLES + dynamicStyles}</style>

            {layersData.map(layer => (
                <div
                    key={layer.className}
                    className={`ls-parallax-layer ${layer.className}`}
                />
            ))}
        </section>
    );
};

export default React.memo(MountainVistaParallax);
