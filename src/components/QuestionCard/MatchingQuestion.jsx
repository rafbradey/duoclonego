import AppIcon from "../icons/AppIcon.jsx";
import { playMatchSelectSound, playMatchSuccessSound, playMatchMismatchSound, playMatchCompleteFlourish } from "../../utils/uiSfx.js";
import { useState, useMemo, useRef, useEffect } from "react";
import TallManText from "../TallManText/TallManText.jsx";
import { normalizeMatchingPairs } from "../../services/questionGenerator.js";
import "./MatchingQuestion.css";

/**
 * Modern Fisher-Yates array shuffle.
 */
function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function MatchingQuestionRound({
    question,
    onSelect,
    isSubmitted = false
}) {
    const rawPairs = useMemo(() => {
        const inputPairs = question?.pairs || [];
        return normalizeMatchingPairs(inputPairs);
    }, [question]);

    // Shuffled column items derived deterministically for this question instance
    const leftItems = useMemo(() => shuffle(rawPairs.map((p) => p.left)), [rawPairs]);
    const rightItems = useMemo(() => shuffle(rawPairs.map((p) => p.right)), [rawPairs]);

    // Match and selection states
    const [selectedLeft, setSelectedLeft] = useState(null);
    const [selectedRight, setSelectedRight] = useState(null);
    const [matchedMap, setMatchedMap] = useState({});
    const [shakingLeft, setShakingLeft] = useState(null);
    const [shakingRight, setShakingRight] = useState(null);
    const [justMatchedPair, setJustMatchedPair] = useState(null);

    const isPairMatch = (left, right) => {
        const lNorm = String(left).trim().toLowerCase();
        const rNorm = String(right).trim().toLowerCase();
        return rawPairs.some(
            (p) => {
                const pl = String(p.left).trim().toLowerCase();
                const pr = String(p.right).trim().toLowerCase();
                return (pl === lNorm && pr === rNorm) || (pl === rNorm && pr === lNorm);
            }
        );
    };

    const mismatchTimer = useRef(null);
    const pulseTimer = useRef(null);
    const busy = useRef(false);
    const completed = useRef(false);
    const latestMap = useRef({});
    useEffect(() => {
        busy.current = isSubmitted;
        if (isSubmitted) { clearTimeout(mismatchTimer.current); clearTimeout(pulseTimer.current); }
        return () => { clearTimeout(mismatchTimer.current); clearTimeout(pulseTimer.current); };
    }, [isSubmitted]);

    const choose = (side, item) => {
        const map = latestMap.current;
        if (isSubmitted || busy.current || completed.current || (side === "left" ? map[item] : Object.values(map).includes(item))) return;
        const same = side === "left" ? selectedLeft : selectedRight;
        if (same === item) return;
        const left = side === "left" ? item : selectedLeft;
        const right = side === "right" ? item : selectedRight;
        if (!left || !right) {
            playMatchSelectSound();
            if (side === "left") setSelectedLeft(item); else setSelectedRight(item);
            return;
        }
        if (isPairMatch(left, right)) {
            const nextMap = { ...map, [left]: right };
            latestMap.current = nextMap;
            const count = Object.keys(nextMap).length;
            if (count === rawPairs.length) playMatchCompleteFlourish();
            else playMatchSuccessSound({ matchedCount: count, totalPairs: rawPairs.length });
            setMatchedMap(nextMap);
            setJustMatchedPair({ left, right });
            setSelectedLeft(null); setSelectedRight(null);
            clearTimeout(pulseTimer.current);
            pulseTimer.current = setTimeout(() => setJustMatchedPair(null), 500);
            if (count === rawPairs.length) { completed.current = true; onSelect(JSON.stringify(nextMap)); }
        } else {
            busy.current = true;
            playMatchMismatchSound();
            setShakingLeft(left); setShakingRight(right);
            mismatchTimer.current = setTimeout(() => {
                setShakingLeft(null); setShakingRight(null);
                setSelectedLeft(null); setSelectedRight(null);
                busy.current = false;
            }, 450);
        }
    };
    const handleLeftClick = (item) => choose("left", item);
    const handleRightClick = (item) => choose("right", item);

    const matchedCount = Object.keys(matchedMap).length;
    const totalPairs = rawPairs.length;

    return (
        <div className="matching-question-root">
            <header className="matching-prompt-header">
                <h2 className="matching-prompt-title">
                    {question.prompt || "Tap the matching pairs:"}
                </h2>
                <p className="matching-prompt-hint">
                    Select a medication, then tap its look-alike / sound-alike counterpart.
                </p>
            </header>

            <div className="matching-progress-bar" aria-live="polite">
                <span>Matched Pairs</span>
                <span className="matching-progress-count">
                    {matchedCount} / {totalPairs} Complete
                </span>
            </div>

            <div className="matching-columns-grid">
                {/* Left Column */}
                <div className="matching-column" role="group" aria-label="Primary medications">
                    <span className="matching-col-header">Primary Medication</span>
                    {leftItems.map((item) => {
                        const isMatched = Boolean(matchedMap[item]);
                        const isSelected = selectedLeft === item;
                        const isShaking = shakingLeft === item;
                        const isJustMatched = justMatchedPair?.left === item;

                        let btnClass = "matching-tile-btn";
                        if (isMatched) btnClass += " matched";
                        if (isSelected) btnClass += " selected";
                        if (isShaking) btnClass += " wrong animate-shake";
                        if (isJustMatched) btnClass += " just-matched";

                        return (
                            <button
                                key={item}
                                type="button"
                                className={btnClass}
                                onClick={() => handleLeftClick(item)}
                                disabled={isSubmitted || isMatched}
                                aria-pressed={isSelected || isMatched}
                                aria-label={`${item}${isMatched ? " (matched)" : isSelected ? " (selected)" : ""}`}
                            >
                                <span className="matching-tile-text">
                                    <TallManText name={item} />
                                </span>
                                <span className="matching-tile-icon" aria-hidden="true">
                                    {isMatched && <AppIcon name="check-seal" size={17} className="tile-icon-matched" />}
                                    {isShaking && <AppIcon name="alert-seal" size={17} className="tile-icon-wrong" />}
                                    {!isMatched && !isShaking && isSelected && <AppIcon name="xp" size={15} />}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Right Column */}
                <div className="matching-column" role="group" aria-label="Confusable counterparts">
                    <span className="matching-col-header">Confused Counterpart</span>
                    {rightItems.map((item) => {
                        const isMatched = Object.values(matchedMap).includes(item);
                        const isSelected = selectedRight === item;
                        const isShaking = shakingRight === item;
                        const isJustMatched = justMatchedPair?.right === item;

                        let btnClass = "matching-tile-btn";
                        if (isMatched) btnClass += " matched";
                        if (isSelected) btnClass += " selected";
                        if (isShaking) btnClass += " wrong animate-shake";
                        if (isJustMatched) btnClass += " just-matched";

                        return (
                            <button
                                key={item}
                                type="button"
                                className={btnClass}
                                onClick={() => handleRightClick(item)}
                                disabled={isSubmitted || isMatched}
                                aria-pressed={isSelected || isMatched}
                                aria-label={`${item}${isMatched ? " (matched)" : isSelected ? " (selected)" : ""}`}
                            >
                                <span className="matching-tile-text">
                                    <TallManText name={item} />
                                </span>
                                <span className="matching-tile-icon" aria-hidden="true">
                                    {isMatched && <AppIcon name="check-seal" size={17} className="tile-icon-matched" />}
                                    {isShaking && <AppIcon name="alert-seal" size={17} className="tile-icon-wrong" />}
                                    {!isMatched && !isShaking && isSelected && <AppIcon name="xp" size={15} />}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export default function MatchingQuestion(props) {
    const identity = JSON.stringify([props.question?.id, props.question?._retryInstanceId, props.question?.pairs]);
    return <MatchingQuestionRound key={identity} {...props} />;
}
