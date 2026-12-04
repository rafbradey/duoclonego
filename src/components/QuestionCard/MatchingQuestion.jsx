import AppIcon from "../icons/AppIcon.jsx";
import { playMatchSelectSound, playMatchCompleteFlourish } from "../../utils/uiSfx.js";
import { useState, useMemo, useRef, useEffect } from "react";
import TallManText from "../TallManText/TallManText.jsx";
import { synchronizeMatchingQuestion, isMatchingSelectionComplete } from "../../services/questionGenerator.js";
import "./MatchingQuestion.css";

function MatchingQuestionRound({ question, onSelect, isSubmitted = false }) {
    const board = useMemo(() => synchronizeMatchingQuestion({ ...question, type: "matching" }), [question]);
    const [pending, setPending] = useState({ left: null, right: null });
    const [linked, setLinked] = useState({});
    const latest = useRef({});
    const celebrated = useRef(false);
    useEffect(() => {
        if (!isSubmitted || celebrated.current) return;
        celebrated.current = true;
        if (board.pairs.length > 0 && board.pairs.every(pair => linked[pair.left] === pair.right)) playMatchCompleteFlourish();
    }, [isSubmitted, board, linked]);
    const choose = (side, item) => {
        if (isSubmitted) return;
        playMatchSelectSound();
        const map = { ...latest.current };
        const existing = Object.entries(map).find(([left, right]) => side === "left" ? left === item : right === item);
        if (existing) {
            delete map[existing[0]];
            latest.current = map; setLinked(map); setPending({ left: null, right: null }); onSelect(null);
            return;
        }
        const next = { ...pending, [side]: pending[side] === item ? null : item };
        if (next.left && next.right) {
            map[next.left] = next.right;
            latest.current = map; setLinked(map); setPending({ left: null, right: null });
            onSelect(isMatchingSelectionComplete(board, map) ? JSON.stringify(map) : null);
        } else setPending(next);
    };
    const entries = Object.entries(linked);
    const tile = (side, item) => {
        const index = entries.findIndex(([left, right]) => side === "left" ? left === item : right === item);
        const pair = entries[index];
        const paired = Boolean(pair);
        const correct = isSubmitted && paired && board.pairs.some(p => p.left === pair[0] && p.right === pair[1]);
        const wrong = isSubmitted && paired && !correct;
        const selected = pending[side] === item;
        const state = isSubmitted ? correct ? "correct" : wrong ? "incorrect" : "unanswered" : paired ? "linked" : selected ? "selected" : "idle";
        return <button key={item} type="button" className={`matching-tile-btn${correct ? " matched" : wrong ? " wrong" : paired || selected ? " selected" : ""}`} data-match-state={state} onClick={() => choose(side, item)} disabled={isSubmitted} aria-pressed={paired || selected} aria-label={`${item}${paired ? ` (pair ${index + 1}${isSubmitted ? correct ? ", correct" : ", incorrect" : ", tap to unpair"})` : selected ? " (selected)" : ""}`}>
            <span className="matching-tile-text"><TallManText name={item} /></span>
            <span className="matching-tile-icon" aria-hidden="true">{isSubmitted && paired ? <AppIcon name={correct ? "check-seal" : "alert-seal"} size={17} /> : paired ? <span className="matching-pending-badge">{index + 1}</span> : null}</span>
        </button>;
    };
    return <div className="matching-question-root">
        <header className="matching-prompt-header"><h2 className="matching-prompt-title">{question.prompt || "Link each medication to its counterpart:"}</h2><p className="matching-prompt-hint">Link a left and right tile. Tap a linked tile to undo. Press CHECK when all pairs are ready.</p></header>
        <div className="matching-progress-bar" aria-live="polite"><span>{isSubmitted ? "Pairs checked" : "Pairs linked"}</span><span className="matching-progress-count">{entries.length} / {board.pairs.length} {isSubmitted ? "Checked" : "Ready"}</span></div>
        <div className="matching-columns-grid"><div className="matching-column" role="group" aria-label="Primary medications"><span className="matching-col-header">Primary Medication</span>{board.leftItems.map(item => tile("left", item))}</div><div className="matching-column" role="group" aria-label="Confusable counterparts"><span className="matching-col-header">Confused Counterpart</span>{board.rightItems.map(item => tile("right", item))}</div></div>
    </div>;
}
export default function MatchingQuestion(props) {
    const identity = JSON.stringify([props.question?.id, props.question?._retryInstanceId, props.question?.pairs]);
    return <MatchingQuestionRound key={identity} {...props} />;
}
