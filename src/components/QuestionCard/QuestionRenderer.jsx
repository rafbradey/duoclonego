import { playNavTapSound } from "../../utils/uiSfx.js";
import DispensingDefenseQuestion from "./DispensingDefenseQuestion.jsx";
import MultipleChoiceQuestion from "./MultipleChoiceQuestion.jsx";
import MatchingQuestion from "./MatchingQuestion.jsx";
import TallManQuestion from "./TallManQuestion.jsx";
import SoundAlikeQuestion from "./SoundAlikeQuestion.jsx";
import "./QuestionRenderer.css";

/**
 * QuestionRenderer acts as a strategy dispatcher for rendering questions
 * based on question.type.
 *
 * Supported types:
 * - "tall_man": Constructed-response Tall Man lettering capitalization
 * - "dispensing_defense": Simulated prescription verification choice grid
 * - "multiple_choice": Standard multi-option choice grid
 * - "true_false": Binary choice evaluation (uses choice grid)
 * - "matching": Interactive tap-to-match pair tiles
 * - "sound_alike": Acoustic discrimination and oral read-back practice
 *
 * Official citations are displayed post-submission in the Feedback Drawer.
 *
 * @param {Object} props
 * @param {Object} props.question - Question definition object
 * @param {string} props.selectedAnswer - Currently selected answer value
 * @param {Function} props.onSelect - Callback invoked when an answer is chosen
 * @param {Function} [props.onSubmit] - Callback to submit when Enter is pressed
 * @param {boolean} [props.isSubmitted=false] - Whether the current answer has been submitted
 * @param {boolean} [props.isPracticeMode=false] - Whether the question is shown in review/practice modes
 */
function QuestionRenderer({
    question,
    selectedAnswer,
    onSelect,
    onSubmit,
    isSubmitted = false,
    trialTargetChoice = null,
    compact = false
}) {
    if (!question) return null;

    const selectChoice = (answer) => {
        if (isSubmitted || answer === selectedAnswer) return;
        playNavTapSound();
        onSelect(answer);
    };

    let content;

    switch (question.type) {
        case "dispensing_defense":
            content = <DispensingDefenseQuestion question={question} selectedAnswer={selectedAnswer} onSelect={selectChoice} isSubmitted={isSubmitted} />;
            break;

        case "sound_alike":
            content = (
                <SoundAlikeQuestion
                    key={question.id}
                    question={question}
                    selectedAnswer={selectedAnswer}
                    onSelect={selectChoice}
                    isSubmitted={isSubmitted}
                />
            );
            break;

        case "tall_man":
            content = (
                <TallManQuestion
                    compact={compact}
                    key={question.id}
                    question={question}
                    selectedAnswer={selectedAnswer}
                    onSelect={onSelect}
                    onSubmit={onSubmit}
                    isSubmitted={isSubmitted}
                />
            );
            break;

        case "matching":
            content = (
                <MatchingQuestion
                    key={question.id}
                    question={question}
                    onSelect={onSelect}
                    isSubmitted={isSubmitted}
                />
            );
            break;

        case "multiple_choice":
        case "true_false":
            content = (
                <MultipleChoiceQuestion
                    trialTargetChoice={trialTargetChoice}                    question={question}
                    selectedAnswer={selectedAnswer}
                    onSelect={selectChoice}
                    isSubmitted={isSubmitted}
                />
            );
            break;

        default:
            if (Array.isArray(question.choices) && question.choices.length > 0) {
                content = (
                    <MultipleChoiceQuestion
                        trialTargetChoice={trialTargetChoice}                        question={question}
                        selectedAnswer={selectedAnswer}
                        onSelect={selectChoice}
                        isSubmitted={isSubmitted}
                    />
                );
            } else {
                content = (
                    <div className="question-unsupported duo-card" style={{ textAlign: "center", padding: "2rem" }}>
                        <h2 className="heading-md">{question.prompt || "Question"}</h2>
                        <p className="body-text-muted" style={{ marginTop: "1rem" }}>
                            Question type &quot;{question.type}&quot; is not yet supported in this version.
                        </p>
                    </div>
                );
            }
    }

    const typeClass = question?.type ? `question-type-${question.type}` : "";

    return (
        <div className={`question-renderer-container ${typeClass}`.trim()}>
            {content}
        </div>
    );
}

export default QuestionRenderer;
