import ClinicalPropCard from "../ClinicalPropCard/ClinicalPropCard.jsx";
import AppIcon from "../icons/AppIcon.jsx";
import TallManText from "../TallManText/TallManText.jsx";
import TermInfoBadge from "../TermInfoBadge/TermInfoBadge.jsx";
import { evaluateAnswer } from "../../services/lessonEngine.js";
import "./MultipleChoiceQuestion.css";
import "./DispensingDefenseQuestion.css";

export default function DispensingDefenseQuestion({ question, selectedAnswer, onSelect, isSubmitted = false }) {
    const order = question.rxOrder || {};
    return (
        <div className="dispensing-defense-question">
            <ClinicalPropCard propKey="rx_pad" className="defense-rx-card" headerTitle="Simulated Prescription Order" badgeText="Training Order" ariaLabel="Simulated prescription order">
                <dl>
                    {[["Patient", order.patientLabel], ["Prescriber", order.prescriber], ["Indication", order.indication], ["Ordered medication", order.orderedText], ["Dosage / formulation", order.dosage], ["Quantity", order.quantity]].map(([label, value]) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>
                                {value || "Not specified"}
                                {(label === "Indication" || label === "Dosage / formulation") && value ? (
                                    <TermInfoBadge text={value} maxTerms={2} />
                                ) : null}
                            </dd>
                        </div>
                    ))}
                </dl>
                {order.alertNote && (
                    <p className="defense-rx-alert">
                        {order.alertNote}
                        <TermInfoBadge text={order.alertNote} maxTerms={2} />
                    </p>
                )}
            </ClinicalPropCard>
            <h2 className="mc-question-prompt heading-md">{question.prompt}</h2>
            <div className="mc-choices-grid" role="radiogroup" aria-label="Prescription verification choices">
                {(question.choices || []).map((choice, index) => {
                    const selected = selectedAnswer === choice;
                    const correct = isSubmitted && evaluateAnswer(question, choice).isCorrect;
                    const incorrect = isSubmitted && selected && !correct;
                    return (
                        <button key={choice} type="button" role="radio" aria-checked={selected} disabled={isSubmitted} onClick={() => onSelect(choice)} className={`mc-choice-btn defense-choice ${selected ? "selected" : ""} ${correct ? "correct" : ""} ${incorrect ? "incorrect" : ""}`}>
                            <span className="mc-choice-index">{index + 1}</span>
                            <span className="mc-choice-text"><TallManText name={choice} /></span>
                            {correct ? <AppIcon name="check-seal" size={18} aria-label="Verified answer" /> : incorrect ? <AppIcon name="alert-seal" size={18} aria-label="Incorrect selection" /> : null}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
