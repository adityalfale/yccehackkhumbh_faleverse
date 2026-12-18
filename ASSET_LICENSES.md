# Anatomical 3D Asset Licenses and Attribution

All anatomical 3D models distributed inside `public/models/anatomy/` (and shared with `vr-viewer/public/models/anatomy/` in Phase 6) originate from the **HuBMAP Human Reference Atlas (HRA) Common Coordinate Framework (CCF) 3D Reference Object Library**.

## Primary Source Details

- **Original Source:** NIH HuBMAP Consortium — CCF 3D Reference Object Library (`https://github.com/hubmapconsortium/ccf-3d-reference-object-library` / `https://humanatlas.io/`)
- **Authors / Contributors:** HuBMAP Consortium, Indiana University Cyberinfrastructure for Network Science (CNS) Center, Allen Institute for Brain Science (Brain reference), Stony Brook University (Colon reference), and the National Library of Medicine Visible Human Project (`VH_Male` v1.1, v1.2, v1.4 datasets)
- **Licence:** Creative Commons Attribution 4.0 International (**CC BY 4.0**) — full license text at `https://creativecommons.org/licenses/by/4.0/`
- **Download Date:** 2026-12-18

## Attribution Requirements (CC BY 4.0)

Under Creative Commons Attribution 4.0 International:
1. Credit is given to the **HuBMAP Consortium — Human Reference Atlas CCF 3D Reference Object Library (NIH)** and original contributing institutions (Visible Human Project / Allen Institute / Stony Brook University).
2. A link to the CC BY 4.0 license (`https://creativecommons.org/licenses/by/4.0/`) is retained alongside documentation and in the interactive viewer source links.
3. Modifications for web delivery are explicitly disclosed below. No endorsement by NIH or HuBMAP is implied.

## Local Asset Inventory and Modifications

| Local File (`public/models/anatomy/`) | Upstream Source Path | Anatomical Structures Mapped | Modifications Applied |
| --- | --- | --- | --- |
| `allen-m-brain.glb` | `VH_Male/v1.2/Allen_M_Brain.glb` | Brain (`Brain`) | Geometry simplification & `KHR_mesh_quantization` via `@gltf-transform/cli` (`--join false`) preserving mesh names |
| `vh-m-larynx.glb` | `VH_Male/v1.4/3d-vh-m-larynx.glb` | Larynx & Upper Airway (`VH_M_thyroid_cartilage`, `VH_M_cricoid_cartilage`, etc.) | Unmodified upstream GLB |
| `vh-m-trachea.glb` | `VH_Male/v1.4/3d-vh-m-trachea.glb` | Trachea & Carina (`VH_M_trachea`, `VH_M_tracheal_cartilage`, `VH_M_carina`) | Unmodified upstream GLB |
| `vh-m-main-bronchus.glb` | `VH_Male/v1.4/3d-vh-m-main-bronchus.glb` | Main Bronchi (`VH_M_left_main_bronchus`, `VH_M_right_main_bronchus`) | Unmodified upstream GLB |
| `vh-m-lung.glb` | `VH_Male/v1.2/VH_M_Lung.glb` | Left Lung (`_L`) & Right Lung (`_R`) bronchopulmonary segments | Geometry simplification & `KHR_mesh_quantization` (`--join false`) preserving `_L`/`_R` mesh names |
| `vh-m-heart.glb` | `VH_Male/v1.2/VH_M_Heart.glb` | Heart chambers & valves | Geometry simplification & `KHR_mesh_quantization` (`--join false`) preserving mesh names |
| `vh-m-liver.glb` | `VH_Male/v1.2/VH_M_Liver.glb` | Liver capsule & segments | Unmodified upstream GLB |
| `vh-m-spleen.glb` | `VH_Male/v1.2/VH_M_Spleen.glb` | Spleen surfaces & hilum | Unmodified upstream GLB |
| `vh-m-pancreas.glb` | `VH_Male/v1.2/VH_M_Pancreas.glb` | Pancreas head, neck, body, tail | Unmodified upstream GLB |
| `vh-m-kidney-l.glb` | `VH_Male/v1.2/VH_M_Kidney_L.glb` | Left Kidney cortex, medulla, papillae | Unmodified upstream GLB |
| `vh-m-kidney-r.glb` | `VH_Male/v1.2/VH_M_Kidney_R.glb` | Right Kidney cortex, medulla, papillae | Unmodified upstream GLB |
| `vh-m-small-intestine.glb` | `VH_Male/v1.2/VH_M_Small_Intestine.glb` | Duodenum, jejunum, ileum | Unmodified upstream GLB |
| `vh-m-large-intestine.glb` | `VH_Male/v1.2/SBU_M_Intestine_Large.glb` | Ascending, transverse, descending, sigmoid colon & rectum | Unmodified upstream GLB |
| `vh-m-vertebrae.glb` | `VH_Male/v1.2/VH_M_Vertebrae.glb` | Cervical, thoracic, lumbar vertebrae | Geometry simplification & `KHR_mesh_quantization` (`--join false`) preserving vertebra names |
| `vh-m-pelvis.glb` | `VH_Male/v1.2/VH_M_Pelvis.glb` | Sacrum, coccyx, ilia, pubic bones | Unmodified upstream GLB |
| `vh-m-skin.glb` | `VH_Male/v1.1/VH_M_Skin.glb` | Full-body surface reference contour (`VH_M_skin`) | Unmodified upstream GLB; rendered as semi-transparent anatomical frame |

## Educational Scope Statement

All 3D models represent **normal reference anatomy**. Highlighting and guided-tour ordering are strictly educational and do not depict disease progression, pathology severity, or predictive targeting.
