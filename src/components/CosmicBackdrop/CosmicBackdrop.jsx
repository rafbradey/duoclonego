import "./CosmicBackdrop.css";

const STAR_POSITIONS = [[32, 66], [116, 216], [202, 39], [270, 326], [333, 126], [412, 48], [482, 289], [559, 87], [630, 349], [711, 183], [779, 43], [847, 298], [923, 116], [1012, 365], [1093, 70], [1172, 224]];

export default function CosmicBackdrop() {
    return <div className="cosmic-atmosphere" aria-hidden="true">
        <svg className="cosmic-starfield cosmic-stars-far" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice">{STAR_POSITIONS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="1" />)}</svg>
        <svg className="cosmic-starfield cosmic-stars-near" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice">{STAR_POSITIONS.filter((_, index) => index % 2 === 0).map(([x, y]) => <path key={x} d={`M${x + 49} ${y + 30}v6m-3-3h6`} />)}</svg>
        <span className="cosmic-dust cosmic-dust-one" /><span className="cosmic-dust cosmic-dust-two" />
    </div>;
}

