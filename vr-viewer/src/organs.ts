export interface VrOrganSpec {
  id: string;
  name: string;
  file: string;
  colorHex: string;
  focusTarget: [number, number, number];
  summary: string;
  opacity: number;
  isSurface?: boolean;
}

export const VR_ANATOMY_ORGANS: VrOrganSpec[] = [
  {
    id: "brain",
    name: "Brain",
    file: "allen-m-brain.glb",
    colorHex: "#F4A261",
    focusTarget: [0, 0.83, 0],
    summary: "Cranial central nervous control centre (Allen / HuBMAP CCF).",
    opacity: 1,
  },
  {
    id: "larynx",
    name: "Larynx & Upper Airway",
    file: "vh-m-larynx.glb",
    colorHex: "#38BDF8",
    focusTarget: [0, 0.66, 0.04],
    summary: "Cartilaginous conducting airway protecting the lower tract.",
    opacity: 1,
  },
  {
    id: "trachea",
    name: "Trachea",
    file: "vh-m-trachea.glb",
    colorHex: "#22D3EE",
    focusTarget: [0, 0.6, 0.02],
    summary: "Conducts warmed air downward toward the carina and bronchi.",
    opacity: 1,
  },
  {
    id: "main-bronchus",
    name: "Main Bronchi",
    file: "vh-m-main-bronchus.glb",
    colorHex: "#0EA5E9",
    focusTarget: [0.01, 0.53, -0.01],
    summary: "Primary bifurcation dividing airflow into left and right lungs.",
    opacity: 1,
  },
  {
    id: "lungs",
    name: "Lungs (Left & Right)",
    file: "vh-m-lung.glb",
    colorHex: "#F472B6",
    focusTarget: [0, 0.54, 0],
    summary: "Bilateral thoracic organs carrying out alveolar gas exchange.",
    opacity: 0.9,
  },
  {
    id: "heart",
    name: "Heart",
    file: "vh-m-heart.glb",
    colorHex: "#E11D48",
    focusTarget: [0.02, 0.48, 0.04],
    summary: "Four-chamber muscular pump powering pulmonary and systemic circulation.",
    opacity: 1,
  },
  {
    id: "liver",
    name: "Liver",
    file: "vh-m-liver.glb",
    colorHex: "#B45309",
    focusTarget: [-0.04, 0.37, 0.01],
    summary: "Upper abdominal metabolic gland synthesising proteins and bile.",
    opacity: 1,
  },
  {
    id: "spleen",
    name: "Spleen",
    file: "vh-m-spleen.glb",
    colorHex: "#9333EA",
    focusTarget: [0.08, 0.37, -0.04],
    summary: "Secondary lymphoid organ filtering erythrocytes and blood-borne antigens.",
    opacity: 1,
  },
  {
    id: "pancreas",
    name: "Pancreas",
    file: "vh-m-pancreas.glb",
    colorHex: "#EAB308",
    focusTarget: [0.02, 0.34, 0.01],
    summary: "Retroperitoneal exocrine and endocrine gland supporting digestion and glucose control.",
    opacity: 1,
  },
  {
    id: "kidney-l",
    name: "Left Kidney",
    file: "vh-m-kidney-l.glb",
    colorHex: "#DC2626",
    focusTarget: [0.07, 0.3, -0.03],
    summary: "Retroperitoneal filtration organ regulating electrolytes and fluid volume.",
    opacity: 1,
  },
  {
    id: "kidney-r",
    name: "Right Kidney",
    file: "vh-m-kidney-r.glb",
    colorHex: "#EF4444",
    focusTarget: [-0.06, 0.29, -0.01],
    summary: "Paired filtration organ positioned beneath the right hepatic lobe.",
    opacity: 1,
  },
  {
    id: "small-intestine",
    name: "Small Intestine",
    file: "vh-m-small-intestine.glb",
    colorHex: "#FDBA74",
    focusTarget: [0.03, 0.23, 0.06],
    summary: "Coiled duodenum, jejunum, and ileum mediating nutrient absorption.",
    opacity: 1,
  },
  {
    id: "large-intestine",
    name: "Large Intestine",
    file: "vh-m-large-intestine.glb",
    colorHex: "#FB923C",
    focusTarget: [0.01, 0.19, 0.03],
    summary: "Colonic frame reabsorbing water and electrolytes.",
    opacity: 1,
  },
  {
    id: "pelvis",
    name: "Pelvic Skeleton",
    file: "vh-m-pelvis.glb",
    colorHex: "#94A3B8",
    focusTarget: [0.01, 0.08, -0.03],
    summary: "Weight-bearing skeletal ring shielding pelvic viscera.",
    opacity: 0.72,
  },
  {
    id: "skin",
    name: "Body Surface Envelope",
    file: "vh-m-skin.glb",
    colorHex: "#38BDF8",
    focusTarget: [0, 0.36, 0],
    summary: "Full-body spatial reference envelope.",
    opacity: 0.13,
    isSurface: true,
  },
];

export const VR_TOUR_ORGANS = VR_ANATOMY_ORGANS.filter((o) => !o.isSurface).slice(0, 6);
