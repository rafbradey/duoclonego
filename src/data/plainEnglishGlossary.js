import lasaPairsData from "./lasaPairs.json" with { type: "json" };

/**
 * Plain-English Glossary for pharmacological, clinical, and LASA safety terms.
 * Written in everyday 1–2 sentence explanations with zero circular medical jargon.
 */
export const GLOSSARY_ENTRIES = [
    // === System & Safety Concepts ===
    {
        id: "tall_man",
        title: "Tall Man Lettering (TML)",
        aliases: ["tall man lettering", "tall man capitals", "tall man", "tml"],
        summary: "An official safety style that capitalizes the different middle or ending letters inside look-alike drug names (like hydrALAZINE vs. hydrOXYzine) so your eyes spot the difference immediately."
    },
    {
        id: "lasa",
        title: "Look-Alike / Sound-Alike (LASA)",
        aliases: ["look-alike sound-alike", "look-alike / sound-alike", "look-alike & sound-alike", "soundalike_lookalike", "lookalike_only", "lasa", "sound-alike", "look-alike"],
        summary: "Medications whose names look very similar on a label or sound nearly identical when spoken aloud, making accidental mix-ups more likely."
    },
    {
        id: "high_alert",
        title: "High-Alert Medication",
        aliases: ["high-alert", "high alert"],
        summary: "A medicine that carries a much higher risk of serious harm or life-threatening injury if given to the wrong person or at the wrong dose."
    },
    {
        id: "adaptive_srs",
        title: "Adaptive Spaced Repetition (SRS)",
        aliases: ["adaptive srs", "srs", "spaced repetition"],
        summary: "A memory schedule that brings back pairs you missed sooner while spacing out names you already know well."
    },
    {
        id: "hvpt",
        title: "HVPT (Multi-Voice Ear Training)",
        aliases: ["hvpt", "high-variability phonetic training"],
        summary: "Hearing the same medication spoken by different voices and speaking rates so your ear locks onto the real sound differences rather than one voice."
    },
    {
        id: "prodrug",
        title: "Prodrug",
        aliases: ["prodrug"],
        summary: "An inactive starter medicine that the body—usually the liver—must first convert into its active form before it can work."
    },
    {
        id: "active_metabolite",
        title: "Active Metabolite",
        aliases: ["active metabolite"],
        summary: "A medicine that is already in its ready-to-work active form, so it acts even if the liver cannot convert a starter medicine."
    },
    {
        id: "half_life",
        title: "Half-Life",
        aliases: ["long half-life", "short half-life", "half-life"],
        summary: "How fast the body clears half of a dose. A long half-life stays in the body much longer after each pill."
    },
    {
        id: "depot_suspension",
        title: "Depot / Suspension",
        aliases: ["depot / suspension", "depot", "suspension", "acetate"],
        summary: "A cloudy, slow-release liquid meant for a muscle or joint shot—never injected straight into a vein."
    },
    {
        id: "iv_formulation",
        title: "IV / Parenteral Formulation",
        aliases: ["iv formulation", "iv/oral", "parenteral", "sodium succinate", "bolus"],
        summary: "Medicine prepared as a sterile liquid for fast injection or drip directly into a vein (IV), rather than taken by mouth."
    },
    {
        id: "ophthalmic_otic",
        title: "Ophthalmic / Otic",
        aliases: ["ophthalmic", "otic", "antiglaucoma"],
        summary: "Ophthalmic means made specifically for the eyes (such as eye-pressure or glaucoma treatment); otic means made only for the ears."
    },

    // === Pain Relievers (Opioids & NSAIDs) ===
    {
        id: "semisynthetic_opioid",
        title: "Semisynthetic Opioid Analgesic",
        aliases: ["semisynthetic opioid analgesic"],
        summary: "A lab-modified, extra-strong prescription pain reliever related to morphine. Very small milligram differences can dangerously slow breathing."
    },
    {
        id: "ultra_potent_opioid",
        title: "Ultra-Potent Synthetic Opioid Analgesic",
        aliases: ["ultra-potent synthetic opioid analgesic"],
        summary: "An extremely strong lab-made pain blocker used under close hospital monitoring, where tiny measuring mistakes can quickly stop breathing."
    },
    {
        id: "synthetic_opioid",
        title: "Synthetic Opioid Analgesic",
        aliases: ["synthetic opioid analgesic"],
        summary: "A man-made strong pain reliever used for severe pain or anesthesia that strongly slows pain signals and breathing."
    },
    {
        id: "opioid_analgesic",
        title: "Opioid Analgesic",
        aliases: ["opioid analgesic", "analgesic"],
        summary: "A strong prescription pain reliever that dulls severe pain signals in the brain and spinal cord, and can cause drowsiness or slow breathing."
    },
    {
        id: "nsaid_cox2",
        title: "NSAID (COX-2 Selective)",
        aliases: ["nsaid (cox-2 selective)", "nsaid", "cox-2"],
        summary: "A non-steroid anti-inflammatory pain reliever (like prescription joint-pain pills) designed to calm swelling with less stomach irritation than standard NSAIDs."
    },

    // === Heart, Blood Pressure & Blood Clots ===
    {
        id: "vasodilator",
        title: "Antihypertensive / Vasodilator",
        aliases: ["antihypertensive / vasodilator", "vasodilator", "antihypertensive"],
        summary: "Medicine that lowers blood pressure; a vasodilator works by relaxing and widening tight blood vessels so blood flows more easily."
    },
    {
        id: "alpha2_agonist_bp",
        title: "Alpha-2 Adrenergic Agonist",
        aliases: ["alpha-2 adrenergic agonist"],
        summary: "A medicine that calms stress signals in the brain to lower blood pressure and slow heart rate (or provide deep ICU sedation)."
    },
    {
        id: "ccb",
        title: "Calcium Channel Blocker (CCB)",
        aliases: ["dihydropyridine ccb", "calcium channel blocker", "ccb"],
        summary: "A blood-pressure medicine that relaxes blood vessel walls by calming how calcium enters muscle cells."
    },
    {
        id: "beta_blocker",
        title: "Beta-Blocker",
        aliases: ["cardioselective beta-1 blocker", "beta-blocker", "beta blocker"],
        summary: "A heart and blood-pressure medicine that slows the heartbeat and reduces how hard the heart has to pump."
    },
    {
        id: "inotrope_vasopressor",
        title: "Inotrope / Vasopressor",
        aliases: ["inotrope / vasopressor", "inotrope", "vasopressor", "beta-1 agonist", "dopaminergic agonist"],
        summary: "Critical-care emergency drips: inotropes help a weak heart pump harder, while vasopressors tighten blood vessels to raise dangerously low blood pressure."
    },
    {
        id: "sympathomimetic",
        title: "Sympathomimetic (Adrenaline-Like)",
        aliases: ["direct sympathomimetic", "indirect sympathomimetic amine", "sympathomimetic"],
        summary: "Medicine that mimics fight-or-flight hormones to boost heart rate, blood pressure, or open airways in emergencies like severe allergic shock."
    },
    {
        id: "diuretic",
        title: "Diuretic (Water Pill)",
        aliases: ["potassium-sparing diuretic", "carbonic anhydrase inhibitor", "diuretic"],
        summary: "A 'water pill' that helps the kidneys flush out extra fluid and salt to lower blood pressure, swelling, or eye fluid pressure."
    },
    {
        id: "antiarrhythmic",
        title: "Antiarrhythmic",
        aliases: ["antiarrhythmic", "arrhythmias"],
        summary: "Medicine used to steady an irregular or racing heartbeat, which can become dangerous if swapped or misdosed."
    },
    {
        id: "fibrinolytic_tpa",
        title: "Fibrinolytic Clot-Buster (tPA)",
        aliases: ["tissue plasminogen activator (tpa) fibrinoloytic", "tissue plasminogen activator (tpa) fibrinolytic", "genetically engineered tpa fibrinolytic", "fibrinoloytic", "fibrinolytic", "tpa"],
        summary: "A powerful emergency clot-dissolving medicine used in strokes or heart attacks; wrong dosing can cause severe bleeding."
    },
    {
        id: "anticoagulant",
        title: "Anticoagulant (Blood Thinner)",
        aliases: ["anticoagulant"],
        summary: "A blood-thinning medicine that slows down clot formation inside blood vessels."
    },
    {
        id: "bronchodilator",
        title: "Bronchodilator",
        aliases: ["bronchodilator"],
        summary: "A breathing medicine that relaxes tight airway muscles so air can move more freely into the lungs."
    },

    // === Brain, Mood, Sleep, Seizures & Allergy ===
    {
        id: "anxiolytic",
        title: "Anxiolytic (Anti-Anxiety Medicine)",
        aliases: ["anxiolytic"],
        summary: "A calming medicine prescribed to ease worry, panic, or severe anxiety."
    },
    {
        id: "antihistamine",
        title: "Antihistamine (Allergy Blocker)",
        aliases: ["first-generation h1 antihistamine", "second-generation h1 antihistamine", "antihistamine / anxiolytic / sedative", "antihistamine"],
        summary: "Blocks histamine to calm allergy symptoms like itching, hives, or sneezing. Older (first-generation) types often cause strong drowsiness, while newer types cause very little."
    },
    {
        id: "sedative",
        title: "Sedative / Sedative-Hypnotic",
        aliases: ["sedative-hypnotic", "sedative"],
        summary: "A calming medicine that slows brain activity, making a person very sleepy or relaxed."
    },
    {
        id: "benzodiazepine",
        title: "Benzodiazepine",
        aliases: ["benzodiazepine"],
        summary: "A fast-acting calming medicine used for anxiety, seizures, or sleep; too much causes heavy drowsiness and slowed breathing."
    },
    {
        id: "ssri",
        title: "SSRI Antidepressant",
        aliases: ["ssri antidepressant", "ssri"],
        summary: "A common mood medicine (Selective Serotonin Reuptake Inhibitor) that helps depression and anxiety by keeping more serotonin active in the brain."
    },
    {
        id: "snri",
        title: "SNRI / Nerve-Pain Antidepressant",
        aliases: ["snri antidepressant", "neuropathic pain agent", "snri"],
        summary: "A mood and nerve-pain medicine that balances two brain messengers (serotonin and norepinephrine) to treat depression and ongoing nerve pain."
    },
    {
        id: "tricyclic",
        title: "Tricyclic Antidepressant",
        aliases: ["tricyclic antidepressant", "tricyclic toxicity", "tricyclic"],
        summary: "An older class of antidepressant also used for nerve pain or sleep that requires careful dosing because high amounts affect heart rhythm."
    },
    {
        id: "antidepressant",
        title: "Antidepressant",
        aliases: ["antidepressant"],
        summary: "A prescription medicine that balances brain chemicals to lift persistent low mood, depression, or anxiety."
    },
    {
        id: "antipsychotic",
        title: "Antipsychotic",
        aliases: ["atypical antipsychotic", "second-generation antipsychotic", "first-generation phenothiazine antipsychotic", "antipsychotic"],
        summary: "A brain-calming medicine used for schizophrenia, bipolar disorder, or severe agitation; newer ('atypical') types generally cause fewer stiffness side effects than older types."
    },
    {
        id: "anticonvulsant",
        title: "Anticonvulsant / Antiepileptic",
        aliases: ["anticonvulsant / migraine prophylactic", "antiepileptic / mood stabilizer", "anticonvulsant", "antiepileptic", "migraine prophylactic"],
        summary: "Medicine that steadies overactive electrical signals in the brain to prevent seizures, calm mood swings, or block recurring migraines."
    },
    {
        id: "dopamine_agonist",
        title: "Dopamine D2/D3 Agonist",
        aliases: ["dopamine d2/d3 agonist"],
        summary: "Medicine that acts like natural dopamine in the brain to smooth movement in Parkinson's disease or calm restless legs."
    },
    {
        id: "antiemetic",
        title: "Antiemetic",
        aliases: ["antiemetic"],
        summary: "Medicine that calms nausea, vomiting, or motion sickness."
    },
    {
        id: "anticholinergic",
        title: "Anticholinergic",
        aliases: ["anticholinergic"],
        summary: "Blocks a nerve messenger (acetylcholine), which can cause dry mouth, blurry vision, constipation, or drowsiness."
    },

    // === Diabetes & Hormones ===
    {
        id: "sulfonylurea",
        title: "Sulfonylurea",
        aliases: ["first-generation sulfonylurea", "sulfonylurea"],
        summary: "A blood-sugar pill for type 2 diabetes that pushes the pancreas to release more insulin; taking it by mistake can cause dangerously low blood sugar."
    },
    {
        id: "biguanide",
        title: "Biguanide Antihyperglycemic",
        aliases: ["biguanide antihyperglycemic", "antihyperglycemic", "hypoglycemic"],
        summary: "A diabetes blood-sugar-lowering medicine (like metformin) that helps the body use insulin better without pushing insulin surges."
    },
    {
        id: "insulin_types",
        title: "Insulin (Mealtime vs. Long-Acting)",
        aliases: [
            "rapid-acting insulin analogue",
            "short-acting regular human insulin",
            "intermediate-acting insulin zinc suspension",
            "long-acting peakless basal insulin",
            "insulin"
        ],
        summary: "Hormone shots that lower blood sugar. Rapid/short types cover meals within minutes, while intermediate/basal insulins work slowly all day—mixing them up causes severe highs or lows."
    },
    {
        id: "corticosteroid",
        title: "Corticosteroid / Glucocorticoid",
        aliases: ["long-acting glucocorticoid", "corticosteroid", "glucocorticoid", "methylprednisolone", "steroid"],
        summary: "Anti-inflammatory steroid medicine (not muscle-building steroids) that calms swelling, asthma flares, severe allergies, or autoimmune reactions."
    },
    {
        id: "ovulatory_stimulant",
        title: "Ovulatory Stimulant (Fertility Hormone Blocker)",
        aliases: ["selective estrogen receptor modulator", "ovulatory stimulant"],
        summary: "A fertility tablet that signals the ovaries to release an egg; never to be mixed up with similarly named mood medicines."
    },

    // === Cancer Care (Antineoplastics) & Immune System ===
    {
        id: "immunomodulatory_chemo",
        title: "Immunomodulatory Antineoplastic (Thalidomide Analogue)",
        aliases: ["immunomodulatory antineoplastic", "thalidomide analogue"],
        summary: "A cancer and immune-modifying capsule from the thalidomide drug family that slows tumor growth and alters immune signals; strictly controlled for blood-clot and pregnancy risks."
    },
    {
        id: "alkylating_chemo",
        title: "Platinum Chemotherapy (Alkylating Antineoplastic)",
        aliases: ["alkylating antineoplastic"],
        summary: "A strong cancer infusion that damages cancer-cell DNA so tumors cannot copy themselves; wrong doses can harm kidneys, nerves, or hearing."
    },
    {
        id: "taxane_chemo",
        title: "Taxane Chemotherapy",
        aliases: ["taxane antineoplastic"],
        summary: "A plant-derived cancer infusion that stops tumor cells from dividing; swapping types disrupts cancer treatment and lowers infection-fighting blood cells."
    },
    {
        id: "anthracycline_chemo",
        title: "Anthracycline Chemotherapy",
        aliases: ["anthracycline antineoplastic"],
        summary: "A potent cancer infusion that blocks tumor DNA copying; overdosing can permanently weaken the heart muscle and bone marrow."
    },
    {
        id: "vinca_chemo",
        title: "Vinca Alkaloid Chemotherapy",
        aliases: ["vinca alkaloid antineoplastic"],
        summary: "A cancer infusion made from periwinkle plant compounds that halts cell division; misdosing can cause fatal nerve damage."
    },
    {
        id: "other_antineoplastic",
        title: "Cytotoxic Chemotherapy (Antineoplastic)",
        aliases: [
            "antimetabolite antineoplastic",
            "cytotoxic actinomycin antineoplastic",
            "dna methyltransferase inhibitor antineoplastic",
            "antineoplastic"
        ],
        summary: "A targeted cancer-fighting medicine that stops fast-growing tumor cells; very small dosing mistakes can severely suppress bone marrow."
    },
    {
        id: "immunosuppressant",
        title: "Immunosuppressant",
        aliases: ["calcineurin inhibitor immunosuppressant", "thiopurine immunosuppressant", "immunosuppressant"],
        summary: "Medicine that gently tones down the immune system so the body does not reject a transplanted organ or attack its own tissues."
    },
    {
        id: "dmard",
        title: "DMARD (Immune-Calming Arthritis Drug)",
        aliases: ["disease-modifying antirheumatic drug", "pyrimidine synthesis inhibitor", "aminoquinoline antimalarial", "dmard"],
        summary: "A long-term medicine that slows joint damage in autoimmune arthritis (also related to medicines used for lupus or malaria prevention)."
    },

    // === Infections & Stomach ===
    {
        id: "cephalosporin",
        title: "Cephalosporin / Cephamycin Antibiotic",
        aliases: [
            "third-generation antipseudomonal cephalosporin",
            "third-generation cephalosporin",
            "second-generation cephamycin antibiotic",
            "first-generation cephalosporin",
            "cephalosporin",
            "cephamycin"
        ],
        summary: "Antibiotic families that kill bacterial infections. Different 'generations' cover different germs—including tough hospital bacteria like Pseudomonas—so swaps can let an infection worsen."
    },
    {
        id: "nitroimidazole",
        title: "Nitroimidazole Antibacterial / Antiprotozoal",
        aliases: ["nitroimidazole antibacterial", "antiprotozoal"],
        summary: "An infection-fighting medicine that clears certain bacteria and microscopic parasites (protozoa), such as gut or dental infections."
    },
    {
        id: "lipopeptide",
        title: "Lipopeptide Antibacterial",
        aliases: ["lipopeptide antibacterial"],
        summary: "A hospital IV antibiotic used to treat serious drug-resistant bacterial infections."
    },
    {
        id: "sulfonamide",
        title: "Sulfonamide ('Sulfa') Antibacterial",
        aliases: ["sulfonamide antibacterial", "toxoplasmosis", "otitis media"],
        summary: "A 'sulfa' antibiotic that stops bacteria or parasites from growing, used for urine, ear, or specific parasite infections."
    },
    {
        id: "antimycobacterial",
        title: "Second-Line Antimycobacterial (TB)",
        aliases: ["second-line antimycobacterial"],
        summary: "A specialized backup antibiotic used when standard tuberculosis (TB) medicines do not work."
    },
    {
        id: "antifungal",
        title: "Allylamine Antifungal",
        aliases: ["allylamine antifungal", "antifungal"],
        summary: "Medicine that clears fungal infections (such as stubborn skin or nail fungus)."
    },
    {
        id: "ppi",
        title: "Proton Pump Inhibitor (Acid Reducer)",
        aliases: ["proton pump inhibitor", "ppi"],
        summary: "Medicine that turns down stomach acid pumps to heal ulcers and ease frequent heartburn."
    },

    // === Clinical Risk Terms in Feedback & Descriptions ===
    {
        id: "hypoglycemia",
        title: "Hypoglycemia (Low Blood Sugar)",
        aliases: ["hypoglycemia"],
        summary: "Dangerously low blood sugar, which can cause shakiness, confusion, passing out, or seizures if not treated quickly."
    },
    {
        id: "hypotension",
        title: "Hypotension (Low Blood Pressure)",
        aliases: ["hypotension"],
        summary: "Abnormally low blood pressure that can cause dizziness, fainting, or poor blood flow to vital organs."
    },
    {
        id: "tachycardia",
        title: "Reflex Tachycardia",
        aliases: ["reflex tachycardia", "tachycardia"],
        summary: "A sudden racing heartbeat that happens when the body tries to compensate for a fast drop in blood pressure."
    },
    {
        id: "anaphylaxis",
        title: "Anaphylaxis",
        aliases: ["anaphylaxis"],
        summary: "A sudden, life-threatening allergic reaction that can tighten airways and crash blood pressure within minutes."
    },
    {
        id: "embolism",
        title: "Embolism",
        aliases: ["embolism"],
        summary: "A dangerous blockage inside a blood vessel (for example, from an air bubble, clot, or cloudy injection given into a vein)."
    },
    {
        id: "neurotoxicity",
        title: "Neurotoxicity",
        aliases: ["neurotoxicity"],
        summary: "Harm to nerves or the brain that can cause numbness, severe weakness, seizures, or permanent nerve injury."
    },
    {
        id: "serotonin_toxicity",
        title: "Serotonin Toxicity",
        aliases: ["serotonin toxicity"],
        summary: "A dangerous buildup of the brain chemical serotonin that can cause shivering, high fever, rapid heartbeat, and confusion."
    },
    {
        id: "lactic_acidosis",
        title: "Lactic Acidosis",
        aliases: ["lactic acidosis"],
        summary: "A rare but serious buildup of acid in the bloodstream that causes fast breathing, weakness, and stomach distress."
    },
    {
        id: "marrow_suppression",
        title: "Bone Marrow Suppression / Low WBCs",
        aliases: ["bone marrow suppression", "marrow suppression", "marrow failure", "low wbcs", "white blood cell drops"],
        summary: "Slowed blood-cell production inside the bones, leaving fewer white blood cells (WBCs) to fight infections."
    },
    {
        id: "ovarian_hyperstimulation",
        title: "Ovarian Hyperstimulation",
        aliases: ["ovarian hyperstimulation"],
        summary: "Painful, swollen ovaries with fluid buildup triggered by excess fertility-hormone stimulation."
    },
    {
        id: "renal_function",
        title: "Renal (Kidney)",
        aliases: ["renal patients", "renal"],
        summary: "Related to the kidneys; when kidney filtering is weak, medicines stay in the body longer and build up more easily."
    },
    {
        id: "pseudomonas",
        title: "Pseudomonas",
        aliases: ["non-pseudomonal", "pseudomonas"],
        summary: "A stubborn bacterium that resists many everyday antibiotics and needs specific targeted drugs to clear."
    }
];

const QUALIFIER_NOTES = [
    ["high potency", "High potency means a tiny dose creates a strong effect."],
    ["prodrug", "Prodrug means the liver must activate it first."],
    ["active metabolite", "Active metabolite means it is already ready to work without liver conversion."],
    ["short-acting", "Short-acting means it kicks in fast and wears off sooner."],
    ["intermediate-acting", "Intermediate-acting means its effects last a moderate window—between short- and long-acting options."],
    ["long-acting", "Long-acting means each dose stays active for an extended period."],
    ["long half-life", "Long half-life means the body clears it slowly over days."],
    ["short half-life", "Short half-life means the body clears it quickly; stopping abruptly can trigger rebound symptoms."],
    ["depot / suspension", "Depot/suspension means slow-release cloudy shot—not for veins."],
    ["iv formulation", "IV formulation means a clear liquid prepared specifically for intravenous infusion or injection."],
    ["iv/oral", "Available both by mouth and through a vein (IV) with different dose strengths."],
    ["anticholinergic", "Also blocks acetylcholine nerves, causing dry mouth or drowsiness."],
    ["platinum-based", "Platinum-based means it uses platinum atoms inside the chemotherapy molecule."],
    ["ovulatory stimulant", "Used in fertility care to help trigger egg release."]
];

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSearchPairs() {
    const pairs = [];
    for (const entry of GLOSSARY_ENTRIES) {
        const candidates = new Set([entry.title, ...(entry.aliases || [])]);
        for (const phrase of candidates) {
            const clean = String(phrase || "").trim().toLowerCase();
            if (clean) pairs.push({ phrase: clean, entry });
        }
    }
    // Longest phrase matches first so specific phrases ("Semisynthetic opioid analgesic") beat generic ("analgesic")
    pairs.sort((a, b) => b.phrase.length - a.phrase.length);
    return pairs;
}

const SORTED_SEARCH_PAIRS = buildSearchPairs();
const ENTRY_BY_ID = new Map(GLOSSARY_ENTRIES.map((e) => [e.id, e]));

/**
 * Resolves a single medical/technical term or classOrIndication label into a plain-English card.
 *
 * @param {string} rawTerm
 * @returns {{ id: string, title: string, summary: string } | null}
 */
export function lookupGlossaryEntry(rawTerm) {
    const clean = String(rawTerm || "").trim();
    if (!clean) return null;
    const lower = clean.toLowerCase();

    if (ENTRY_BY_ID.has(lower)) {
        return ENTRY_BY_ID.get(lower);
    }

    const matched = [];
    const seenIds = new Set();

    for (const { phrase, entry } of SORTED_SEARCH_PAIRS) {
        if (seenIds.has(entry.id)) continue;
        const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(phrase)}($|[^a-z0-9])`, "i");
        if (pattern.test(lower)) {
            seenIds.add(entry.id);
            matched.push(entry);
        }
    }

    if (matched.length === 0) return null;

    const primary = matched[0];
    const extras = [];
    if (matched.length > 1) {
        const secondary = matched[1];
        if (!primary.summary.toLowerCase().includes(secondary.title.split(" ")[0].toLowerCase())) {
            extras.push(`${secondary.title}: ${secondary.summary}`);
        }
    }
    for (const [needle, note] of QUALIFIER_NOTES) {
        if (lower.includes(needle) && !primary.summary.toLowerCase().includes(needle)) {
            extras.push(note);
            break;
        }
    }

    if (extras.length === 0) {
        return primary;
    }

    return {
        id: `${primary.id}_combo`,
        title: clean,
        summary: `${primary.summary} ${extras[0]}`
    };
}

/**
 * Scans a sentence or explanation for technical/medical terms and returns up to `maxTerms` plain-English items.
 *
 * @param {string} text
 * @param {number} [maxTerms=3]
 * @returns {Array<{ id: string, title: string, summary: string }>}
 */
export function findGlossaryTermsInText(text, maxTerms = 3) {
    const clean = String(text || "").trim();
    if (!clean) return [];

    const results = [];
    const seenIds = new Set();
    let masked = clean;

    for (const { phrase, entry } of SORTED_SEARCH_PAIRS) {
        if (seenIds.has(entry.id)) continue;
        const pattern = new RegExp(`(^|[^a-z0-9])(${escapeRegExp(phrase)})($|[^a-z0-9])`, "i");
        if (pattern.test(masked)) {
            seenIds.add(entry.id);
            results.push(entry);
            masked = masked.replace(new RegExp(escapeRegExp(phrase), "gi"), " ");
            if (results.length >= maxTerms) break;
        }
    }

    return results;
}

const PAIRS_BY_KEY = new Map();
for (const pair of lasaPairsData.pairs || []) {
    if (!pair?.id) continue;
    const raw = String(pair.id).toLowerCase();
    PAIRS_BY_KEY.set(raw, pair);
    PAIRS_BY_KEY.set(raw.replace("-", "_"), pair);
    PAIRS_BY_KEY.set(raw.replace("_", "-"), pair);
}

/**
 * Resolves full canonical pair record (including drugA/drugB classOrIndication) by LASA pair ID.
 *
 * @param {string} pairId
 * @returns {Object | null}
 */
export function resolveLasaPairRecord(pairId) {
    if (!pairId) return null;
    const clean = String(pairId).trim().toLowerCase();
    return PAIRS_BY_KEY.get(clean) || PAIRS_BY_KEY.get(clean.replace("-", "_")) || null;
}
