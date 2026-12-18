export type AnatomicalSystem =
  | "Nervous"
  | "Respiratory"
  | "Cardiovascular"
  | "Digestive"
  | "Renal"
  | "Skeletal"
  | "Surface";

export interface AnatomicalOrgan {
  id: string;
  name: string;
  system: AnatomicalSystem;
  modelFile: string;
  modelUrl: string;
  lateralityFilter?: "left" | "right" | "all";
  verifiedMeshSamples: string[];
  anatomicalPosition: string;
  biologicalFunction: string;
  educationalDescription: string;
  sourceReferences: { label: string; url: string }[];
  colorHex: string;
  focusTarget: [number, number, number];
  cameraOffset: [number, number, number];
  defaultVisible: boolean;
  defaultOpacity: number;
  isSurfaceShell?: boolean;
}

export interface GuidedTourStep {
  id: string;
  organId: string;
  title: string;
  summary: string;
}

export const ANATOMICAL_SYSTEMS: AnatomicalSystem[] = [
  "Nervous",
  "Respiratory",
  "Cardiovascular",
  "Digestive",
  "Renal",
  "Skeletal",
  "Surface",
];

const HUBMAP_ATLAS_REF = {
  label: "NIH HuBMAP CCF 3D Reference Object Library (CC BY 4.0)",
  url: "https://humanatlas.io/",
};

const MEDLINE_BODY_REF = {
  label: "MedlinePlus Anatomy Health Topics (NLM)",
  url: "https://medlineplus.gov/anatomy.html",
};

export const ANATOMY_ORGANS: AnatomicalOrgan[] = [
  {
    id: "brain",
    name: "Brain",
    system: "Nervous",
    modelFile: "allen-m-brain.glb",
    modelUrl: "/models/anatomy/allen-m-brain.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "Allen_olfactory_bulb_L",
      "Allen_piriform_region_L",
      "Allen_head_of_caudate_L",
    ],
    anatomicalPosition:
      "Superior cranial cavity enclosed within the neurocranium; bilateral cerebral hemispheres superior to the brainstem.",
    biologicalFunction:
      "Central integrative organ regulating cognition, sensory processing, voluntary movement, autonomic homeostasis, and vital reflexes.",
    educationalDescription:
      "Educational reference derived from the Allen Human Brain Atlas inside the NIH Human Reference Atlas. Displays regional cortical and subcortical parcellations aligned to standard Visible Human cranial coordinates.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#F4A261",
    focusTarget: [0, 0.83, 0],
    cameraOffset: [0, 0.87, 0.42],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "larynx",
    name: "Larynx & Upper Airway",
    system: "Respiratory",
    modelFile: "vh-m-larynx.glb",
    modelUrl: "/models/anatomy/vh-m-larynx.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_thyroid_cartilage",
      "VH_M_cricoid_cartilage",
      "VH_M_epiglottic_cartilage",
    ],
    anatomicalPosition:
      "Anterior cervical midline superior to the trachea (C3–C6 vertebral levels), inferior to the pharynx.",
    biologicalFunction:
      "Protects the lower respiratory tract during swallowing via the epiglottis, regulates airflow resistance, and houses the vocal folds.",
    educationalDescription:
      "Displays the articulated laryngeal cartilages (thyroid, cricoid, epiglottic, arytenoid, and corniculate cartilages) forming the upper conducting airway.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#38BDF8",
    focusTarget: [0, 0.664, 0.041],
    cameraOffset: [0.14, 0.68, 0.28],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "trachea",
    name: "Trachea & Main Bronchi",
    system: "Respiratory",
    modelFile: "vh-m-trachea.glb",
    modelUrl: "/models/anatomy/vh-m-trachea.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_trachea",
      "VH_M_tracheal_cartilage",
      "VH_M_carina",
    ],
    anatomicalPosition:
      "Anterior mediastinum and inferior neck, descending anterior to the oesophagus from the cricoid cartilage to the carina (T4–T5).",
    biologicalFunction:
      "Conducts warmed, humidified air between the larynx and the primary bronchi while clearing particulates via mucociliary transport.",
    educationalDescription:
      "Includes hyaline C-shaped tracheal cartilages and the bifurcation at the carina leading toward the left and right pulmonary hila.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#22D3EE",
    focusTarget: [-0.003, 0.597, 0.021],
    cameraOffset: [0.18, 0.62, 0.34],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "main-bronchus",
    name: "Main Bronchi",
    system: "Respiratory",
    modelFile: "vh-m-main-bronchus.glb",
    modelUrl: "/models/anatomy/vh-m-main-bronchus.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_left_main_bronchus",
      "VH_M_right_main_bronchus",
    ],
    anatomicalPosition:
      "Central thoracic bifurcation extending obliquely from the tracheal carina into the left and right pulmonary hila.",
    biologicalFunction:
      "Distributes inspired air symmetrically into the left and right pulmonary lobes through cartilaginous conducting airways.",
    educationalDescription:
      "Anatomical transition segment connecting the trachea to the lobar and segmental bronchi inside both lungs.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#0EA5E9",
    focusTarget: [0.01, 0.526, -0.012],
    cameraOffset: [0.15, 0.55, 0.34],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "left-lung",
    name: "Left Lung",
    system: "Respiratory",
    modelFile: "vh-m-lung.glb",
    modelUrl: "/models/anatomy/vh-m-lung.glb",
    lateralityFilter: "left",
    verifiedMeshSamples: [
      "VH_M_hilum_L",
      "VH_M_left_apical_bronchopulmonary_segment",
      "VH_M_left_lingula_superior_bronchopulmonary_segment",
    ],
    anatomicalPosition:
      "Left hemithorax lateral to the mediastinum and pericardium, divided into superior and inferior lobes by the oblique fissure.",
    biologicalFunction:
      "Facilitates alveolar gas exchange—oxygen uptake into pulmonary capillaries and carbon dioxide elimination.",
    educationalDescription:
      "Two-lobed pulmonary structure featuring the cardiac notch and lingula to accommodate the leftward apex of the heart.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#F472B6",
    focusTarget: [0.072, 0.543, 0.003],
    cameraOffset: [0.3, 0.56, 0.42],
    defaultVisible: true,
    defaultOpacity: 0.92,
  },
  {
    id: "right-lung",
    name: "Right Lung",
    system: "Respiratory",
    modelFile: "vh-m-lung.glb",
    modelUrl: "/models/anatomy/vh-m-lung.glb",
    lateralityFilter: "right",
    verifiedMeshSamples: [
      "VH_M_hilum_R",
      "VH_M_right_lateral_bronchopulmonary_segment",
      "VH_M_right_medial_bronchopulmonary_segment",
    ],
    anatomicalPosition:
      "Right hemithorax superior to the right hemidiaphragm and liver, divided into superior, middle, and inferior lobes.",
    biologicalFunction:
      "Performs primary pulmonary gas exchange across three lobes and ten bronchopulmonary segments.",
    educationalDescription:
      "Shorter and wider than the left lung because the right dome of the diaphragm sits higher over the liver.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#FB7185",
    focusTarget: [-0.072, 0.543, 0.003],
    cameraOffset: [-0.3, 0.56, 0.42],
    defaultVisible: true,
    defaultOpacity: 0.92,
  },
  {
    id: "heart",
    name: "Heart",
    system: "Cardiovascular",
    modelFile: "vh-m-heart.glb",
    modelUrl: "/models/anatomy/vh-m-heart.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_left_cardiac_atrium",
      "VH_M_heart_left_ventricle",
      "VH_M_mitral_valve",
    ],
    anatomicalPosition:
      "Middle mediastinum resting on the diaphragm between the lungs, with its apex directed anteriorly and to the left.",
    biologicalFunction:
      "Four-chamber muscular pump driving systemic arterial circulation and pulmonary venous oxygenation through coordinated cardiac cycles.",
    educationalDescription:
      "Reference cardiac model showing chambers, papillary muscles, and mitral, tricuspid, aortic, and pulmonary valves.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#E11D48",
    focusTarget: [0.019, 0.476, 0.038],
    cameraOffset: [0.16, 0.5, 0.36],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "liver",
    name: "Liver",
    system: "Digestive",
    modelFile: "vh-m-liver.glb",
    modelUrl: "/models/anatomy/vh-m-liver.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_liver_capsule",
      "VH_M_diaphragmatic_surface",
      "VH_M_left_anterolateral_segment",
    ],
    anatomicalPosition:
      "Right upper abdominal quadrant immediately inferior to the diaphragm, extending across the midline into the epigastrium.",
    biologicalFunction:
      "Central metabolic organ synthesising plasma proteins and bile, storing glycogen, and processing absorbed nutrients and xenobiotics.",
    educationalDescription:
      "Segmented hepatic reference showing diaphragmatic and visceral surfaces plus Couinaud functional vascular segments.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#B45309",
    focusTarget: [-0.038, 0.367, 0.011],
    cameraOffset: [-0.22, 0.4, 0.4],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "spleen",
    name: "Spleen",
    system: "Cardiovascular",
    modelFile: "vh-m-spleen.glb",
    modelUrl: "/models/anatomy/vh-m-spleen.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_diaphragmatic_surface_of_spleen",
      "VH_M_hilum_of_spleen",
    ],
    anatomicalPosition:
      "Left upper quadrant deep to ribs 9–11, posterolateral to the stomach and superior to the left colic flexure.",
    biologicalFunction:
      "Secondary lymphoid organ filtering senescent erythrocytes, hosting immune surveillance lymphocytes, and storing platelets.",
    educationalDescription:
      "Displays the diaphragmatic, gastric, renal, and colic impressions along with the vascular splenic hilum.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#9333EA",
    focusTarget: [0.081, 0.37, -0.037],
    cameraOffset: [0.3, 0.39, 0.32],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "pancreas",
    name: "Pancreas",
    system: "Digestive",
    modelFile: "vh-m-pancreas.glb",
    modelUrl: "/models/anatomy/vh-m-pancreas.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_head_of_pancreas",
      "VH_M_body_of_pancreas",
      "VH_M_tail_of_pancreas",
    ],
    anatomicalPosition:
      "Retroperitoneal epigastric and left hypochondriac regions spanning from the duodenal C-loop to the splenic hilum.",
    biologicalFunction:
      "Dual exocrine and endocrine gland secreting digestive enzymes and regulating blood glucose via insulin and glucagon.",
    educationalDescription:
      "Illustrates the head, uncinate process, neck, body, and tail positioned posterior to the stomach region.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#EAB308",
    focusTarget: [0.022, 0.34, 0.009],
    cameraOffset: [0.16, 0.36, 0.36],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "left-kidney",
    name: "Left Kidney",
    system: "Renal",
    modelFile: "vh-m-kidney-l.glb",
    modelUrl: "/models/anatomy/vh-m-kidney-l.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_kidney_capsule_L",
      "VH_M_outer_cortex_of_kidney_L",
      "VH_M_hilum_of_kidney_L",
    ],
    anatomicalPosition:
      "Left retroperitoneal paravertebral gutter (T11–L3), slightly more superior than the right kidney.",
    biologicalFunction:
      "Filters plasma to regulate fluid balance, electrolytes, acid-base equilibrium, and blood pressure homeostasis.",
    educationalDescription:
      "Anatomical cutaway components include renal capsule, cortex, medullary pyramids, papillae, and renal hilum.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#DC2626",
    focusTarget: [0.072, 0.303, -0.027],
    cameraOffset: [0.28, 0.32, 0.32],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "right-kidney",
    name: "Right Kidney",
    system: "Renal",
    modelFile: "vh-m-kidney-r.glb",
    modelUrl: "/models/anatomy/vh-m-kidney-r.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_kidney_capsule_R",
      "VH_M_hilum_of_kidney_R",
      "VH_M_renal_papilla_R_j",
    ],
    anatomicalPosition:
      "Right retroperitoneal space (T12–L3), positioned slightly inferior to the left kidney beneath the right hepatic lobe.",
    biologicalFunction:
      "Maintains systemic fluid and solute balance via glomerular filtration, tubular reabsorption, and erythropoietin secretion.",
    educationalDescription:
      "Includes paired renal cortex, medullary columns, and calyceal drainage architecture aligned to the vertebral column.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#EF4444",
    focusTarget: [-0.064, 0.285, -0.013],
    cameraOffset: [-0.28, 0.31, 0.32],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "small-intestine",
    name: "Small Intestine",
    system: "Digestive",
    modelFile: "vh-m-small-intestine.glb",
    modelUrl: "/models/anatomy/vh-m-small-intestine.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_duodenum_superior",
      "VH_M_jejunum",
      "VH_M_ileum",
    ],
    anatomicalPosition:
      "Central and lower abdominal cavity framed peripherally by the colon, extending from the pylorus to the ileocaecal valve.",
    biologicalFunction:
      "Primary site of enzymatic macronutrient digestion and selective micronutrient and fluid absorption across mucosal villi.",
    educationalDescription:
      "Comprises the C-shaped retroperitoneal duodenum alongside the coiled jejunal and ileal loops.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#FDBA74",
    focusTarget: [0.032, 0.233, 0.063],
    cameraOffset: [0.16, 0.26, 0.44],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "large-intestine",
    name: "Large Intestine",
    system: "Digestive",
    modelFile: "vh-m-large-intestine.glb",
    modelUrl: "/models/anatomy/vh-m-large-intestine.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_ascending_colon",
      "VH_M_transverse_colon",
      "VH_M_descending_colon",
    ],
    anatomicalPosition:
      "Frames the abdominal perimeter along the ascending, transverse, descending, and sigmoid colic segments into the pelvis.",
    biologicalFunction:
      "Reabsorbs residual water and electrolytes, hosts commensal microbiota, and forms and stores solid digestive waste.",
    educationalDescription:
      "Displays the ileocaecal junction, hepatic and splenic flexures, sigmoid colon, and rectum.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#FB923C",
    focusTarget: [0.014, 0.186, 0.027],
    cameraOffset: [-0.18, 0.24, 0.5],
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    id: "vertebrae",
    name: "Vertebral Column",
    system: "Skeletal",
    modelFile: "vh-m-vertebrae.glb",
    modelUrl: "/models/anatomy/vh-m-vertebrae.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_cervical_vertebra_1",
      "VH_M_thoracic_vertebra_1",
    ],
    anatomicalPosition:
      "Posterior midline axial skeleton descending from the atlanto-occipital junction through cervical, thoracic, and lumbar regions.",
    biologicalFunction:
      "Supports upright posture, anchors ribs and deep musculature, and encloses the spinal cord within the vertebral canal.",
    educationalDescription:
      "Includes segmented cervical, thoracic, and lumbar bony vertebrae providing axial anatomical landmarks.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#CBD5E1",
    focusTarget: [0.005, 0.455, -0.049],
    cameraOffset: [0.35, 0.48, -0.45],
    defaultVisible: true,
    defaultOpacity: 0.72,
  },
  {
    id: "pelvis",
    name: "Pelvic Skeleton",
    system: "Skeletal",
    modelFile: "vh-m-pelvis.glb",
    modelUrl: "/models/anatomy/vh-m-pelvis.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: [
      "VH_M_sacrum",
      "VH_M_ilium_compact_bone_L",
      "VH_M_pubis_compact_bone_L",
    ],
    anatomicalPosition:
      "Inferior trunk ring linking the lumbar vertebral column to the lower limbs via the sacroiliac and hip joints.",
    biologicalFunction:
      "Transfers upper-body weight during stance and locomotion while shielding lower abdominal and pelvic viscera.",
    educationalDescription:
      "Displays cortical and trabecular compartments of the sacrum, coccyx, ilia, and pubic bones.",
    sourceReferences: [HUBMAP_ATLAS_REF, MEDLINE_BODY_REF],
    colorHex: "#94A3B8",
    focusTarget: [0.005, 0.075, -0.032],
    cameraOffset: [0.24, 0.14, 0.48],
    defaultVisible: true,
    defaultOpacity: 0.72,
  },
  {
    id: "body-surface",
    name: "Body Surface Envelope",
    system: "Surface",
    modelFile: "vh-m-skin.glb",
    modelUrl: "/models/anatomy/vh-m-skin.glb",
    lateralityFilter: "all",
    verifiedMeshSamples: ["VH_M_skin"],
    anatomicalPosition:
      "Full-body external integumentary reference contour establishing overall human anatomical proportions (1.83 m span).",
    biologicalFunction:
      "External spatial frame showing how thoracic, cranial, and abdominal organs sit inside whole-body coordinates.",
    educationalDescription:
      "Rendered semi-transparently by default so internal systems remain clearly visible in anatomical context.",
    sourceReferences: [HUBMAP_ATLAS_REF],
    colorHex: "#38BDF8",
    focusTarget: [0, 0.32, 0],
    cameraOffset: [0, 0.35, 1.85],
    defaultVisible: true,
    defaultOpacity: 0.14,
    isSurfaceShell: true,
  },
];

export const GUIDED_ANATOMY_TOUR: GuidedTourStep[] = [
  {
    id: "tour-brain",
    organId: "brain",
    title: "Cranial Nervous System Overview",
    summary:
      "Explore the bilateral cerebral hemispheres and subcortical structures within the cranial cavity that coordinate sensory integration and vital autonomic control.",
  },
  {
    id: "tour-airway",
    organId: "trachea",
    title: "Conducting Respiratory Tract",
    summary:
      "Examine the larynx, cartilaginous trachea, and bifurcation at the carina that conduct and condition inspired air toward the lungs.",
  },
  {
    id: "tour-lungs",
    organId: "left-lung",
    title: "Bilateral Pulmonary Architecture",
    summary:
      "Observe the segmented lobes of the lungs positioned in the thoracic cage on either side of the mediastinum for alveolar gas exchange.",
  },
  {
    id: "tour-heart",
    organId: "heart",
    title: "Mediastinal Cardiac Pump",
    summary:
      "Inspect the four-chamber heart resting between the lungs, illustrating how pulmonary and systemic circulation operate continuously.",
  },
  {
    id: "tour-liver",
    organId: "liver",
    title: "Upper Abdominal Visceral Organs",
    summary:
      "Review the liver beneath the right hemidiaphragm alongside adjacent digestive and metabolic organs in the upper abdomen.",
  },
  {
    id: "tour-renal",
    organId: "left-kidney",
    title: "Retroperitoneal Renal System",
    summary:
      "Locate the paired retroperitoneal kidneys flanking the vertebral column, responsible for plasma filtration and fluid homeostasis.",
  },
];

export const DEFAULT_OVERVIEW_CAMERA = {
  target: [0, 0.36, 0] as [number, number, number],
  position: [0, 0.42, 1.85] as [number, number, number],
};

export function getOrganById(id: string | null | undefined): AnatomicalOrgan | null {
  if (!id) return null;
  return ANATOMY_ORGANS.find((organ) => organ.id === id) ?? null;
}

/**
 * Matches an organ's GLTF mesh name when multiple anatomical organs share one multi-mesh GLB (e.g., Left/Right Lung).
 */
export function matchesOrganLaterality(
  meshName: string,
  filter?: AnatomicalOrgan["lateralityFilter"],
): boolean {
  if (!filter || filter === "all") return true;
  if (filter === "left") {
    return /(^|_)l(?:$|_)|(^|_)left(?:$|_)/i.test(meshName);
  }
  return /(^|_)r(?:$|_)|(^|_)right(?:$|_)/i.test(meshName);
}
