import re
from typing import Any

import pandas as pd
import requests
import streamlit as st

# Optional Google Sheets direct connector (install gspread + google-auth)
try:
    import gspread
    from google.oauth2.service_account import Credentials

    GSPREAD_AVAILABLE = True
except ImportError:
    GSPREAD_AVAILABLE = False

# ---------------------------------------------------------------------------
# Page Configuration & Schema Constants
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="Cycling Posture Coach — Rider Intake",
    page_icon="🚴",
    layout="centered",
)

RIDERS_COLUMNS = [
    "rider_id",
    "rider_name",
    "age_years",
    "sex",
    "experience_level",
    "primary_goal",
    "weekly_hours",
    "height_cm",
    "weight_kg",
    "inseam_cm",
    "torso_length_cm",
    "arm_length_cm",
    "femur_length_cm",
    "shoe_size_eu",
    "hamstring_flexibility",
    "hip_mobility",
    "core_stability",
    "discomfort_areas",
    "injury_history_notes",
]

SEX_OPTIONS = ["", "Male", "Female", "Non-binary", "Prefer not to say"]
EXPERIENCE_OPTIONS = ["Beginner", "Intermediate", "Advanced", "Competitive"]
GOAL_OPTIONS = [
    "Comfort/Endurance",
    "Balanced",
    "Performance",
    "Aero/Racing",
    "Rehab",
]
FLEXIBILITY_OPTIONS = ["Low", "Moderate", "High"]
HIP_MOBILITY_OPTIONS = ["", "Low", "Moderate", "High"]
CORE_OPTIONS = ["", 1, 2, 3, 4, 5]
DISCOMFORT_OPTIONS = [
    "None",
    "Anterior Knee",
    "Posterior Knee",
    "Lower Back",
    "Neck/Shoulders",
    "Hands/Wrists",
    "Saddle",
    "Feet",
]

IN_TO_CM = 2.54
LB_TO_KG = 0.45359237


# ---------------------------------------------------------------------------
# Session State Initialization
# ---------------------------------------------------------------------------
def get_empty_form() -> dict[str, Any]:
    return {
        "rider_name": "",
        "age_years": 30,
        "sex": "",
        "experience_level": "Intermediate",
        "primary_goal": "Balanced",
        "weekly_hours": None,
        "unit_system": "Metric (cm / kg)",
        "height_val": None,
        "inseam_val": None,
        "weight_val": None,
        "torso_val": None,
        "arm_val": None,
        "femur_val": None,
        "shoe_size_eu": None,
        "hamstring_flexibility": "Moderate",
        "hip_mobility": "",
        "core_stability": "",
        "discomfort_areas": ["None"],
        "injury_history_notes": "",
    }


if "step" not in st.session_state:
    st.session_state.step = 1
if "form_data" not in st.session_state:
    st.session_state.form_data = get_empty_form()
if "saved_riders" not in st.session_state:
    st.session_state.saved_riders = []
if "last_submission" not in st.session_state:
    st.session_state.last_submission = None
if "last_sync_status" not in st.session_state:
    st.session_state.last_sync_status = None
if "apps_script_url" not in st.session_state:
    st.session_state.apps_script_url = ""


# ---------------------------------------------------------------------------
# Conversion, ID Generation & Google Sheets Sync Helpers
# ---------------------------------------------------------------------------
def to_cm(val: float | None, is_imperial: bool) -> float | None:
    if val is None:
        return None
    return round(val * IN_TO_CM if is_imperial else val, 1)


def to_kg(val: float | None, is_imperial: bool) -> float | None:
    if val is None:
        return None
    return round(val * LB_TO_KG if is_imperial else val, 1)


def next_rider_id(existing_ids: list[str]) -> str:
    max_num = 1  # Assumes RDR-0001 sample row exists in cycling-posture-coach-db
    for rid in existing_ids:
        match = re.search(r"RDR-(\d+)", str(rid))
        if match:
            max_num = max(max_num, int(match.group(1)))
    return f"RDR-{max_num + 1:04d}"


def build_rider_record(data: dict[str, Any], rider_id: str) -> dict[str, Any]:
    is_imp = data["unit_system"].startswith("Imperial")
    discomfort_str = ", ".join(data["discomfort_areas"])

    def blank_if_none(val: Any) -> Any:
        return "" if val is None else val

    return {
        "rider_id": rider_id,
        "rider_name": data["rider_name"].strip(),
        "age_years": int(data["age_years"]),
        "sex": data["sex"],
        "experience_level": data["experience_level"],
        "primary_goal": data["primary_goal"],
        "weekly_hours": blank_if_none(
            round(float(data["weekly_hours"]), 1)
            if data["weekly_hours"] is not None
            else None
        ),
        "height_cm": to_cm(data["height_val"], is_imp),
        "weight_kg": blank_if_none(to_kg(data["weight_val"], is_imp)),
        "inseam_cm": to_cm(data["inseam_val"], is_imp),
        "torso_length_cm": blank_if_none(to_cm(data["torso_val"], is_imp)),
        "arm_length_cm": blank_if_none(to_cm(data["arm_val"], is_imp)),
        "femur_length_cm": blank_if_none(to_cm(data["femur_val"], is_imp)),
        "shoe_size_eu": blank_if_none(
            round(float(data["shoe_size_eu"]), 1)
            if data["shoe_size_eu"] is not None
            else None
        ),
        "hamstring_flexibility": data["hamstring_flexibility"],
        "hip_mobility": data["hip_mobility"],
        "core_stability": data["core_stability"],
        "discomfort_areas": discomfort_str,
        "injury_history_notes": data["injury_history_notes"].strip(),
    }


def append_via_gspread(record: dict[str, Any]) -> tuple[bool, str, str]:
    """Append directly to the Riders tab using Streamlit secrets service account."""
    if not GSPREAD_AVAILABLE:
        return False, "gspread not installed.", record["rider_id"]

    if "gcp_service_account" not in st.secrets:
        return False, "No gcp_service_account found in .streamlit/secrets.toml.", record["rider_id"]

    try:
        scopes = [
            "https://www.googleapis.com/auth/spreadsheets",
            "https://www.googleapis.com/auth/drive",
        ]
        creds = Credentials.from_service_account_info(
            st.secrets["gcp_service_account"], scopes=scopes
        )
        client = gspread.authorize(creds)

        sheet_name = st.secrets.get("spreadsheet_name", "cycling-posture-coach-db")
        workbook = client.open(sheet_name)
        worksheet = workbook.worksheet("Riders")

        existing_ids = worksheet.col_values(1)[1:]
        assigned_id = next_rider_id(existing_ids)
        record["rider_id"] = assigned_id

        row_values = [record[col] for col in RIDERS_COLUMNS]
        worksheet.append_row(row_values, value_input_option="USER_ENTERED")
        return True, f"Synced to '{sheet_name}' → Riders tab.", assigned_id
    except Exception as exc:
        return False, f"Google Sheets API error: {exc}", record["rider_id"]


def append_via_apps_script(
    url: str, record: dict[str, Any]
) -> tuple[bool, str, str]:
    """POST the 19-column rider record to a Google Apps Script Web App URL."""
    try:
        resp = requests.post(url, json={"tab": "Riders", "record": record}, timeout=15)
        resp.raise_for_status()
        payload = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
        assigned_id = payload.get("rider_id", record["rider_id"])
        return True, "Synced via Google Apps Script Web App.", assigned_id
    except Exception as exc:
        return False, f"Webhook sync failed: {exc}", record["rider_id"]


# ---------------------------------------------------------------------------
# Sidebar: Sync Settings & Saved Riders Export
# ---------------------------------------------------------------------------
with st.sidebar:
    st.header("Database Sync")
    sync_mode = st.radio(
        "Destination",
        options=[
            "Local Session Only (CSV Export)",
            "Google Sheets (Service Account)",
            "Google Apps Script Webhook",
        ],
        help="Choose how submitted riders are stored.",
    )

    if sync_mode == "Google Sheets (Service Account)":
        if GSPREAD_AVAILABLE and "gcp_service_account" in st.secrets:
            st.success("Service account secrets detected.")
        else:
            st.info(
                "Add `[gcp_service_account]` and `spreadsheet_name` to "
                "`.streamlit/secrets.toml` and share `cycling-posture-coach-db` "
                "with your service account email."
            )
    elif sync_mode == "Google Apps Script Webhook":
        st.session_state.apps_script_url = st.text_input(
            "Web App URL",
            value=st.session_state.apps_script_url,
            placeholder="https://script.google.com/macros/s/.../exec",
        )

    st.divider()
    st.subheader(f"Saved Riders ({len(st.session_state.saved_riders)})")
    if st.session_state.saved_riders:
        df_riders = pd.DataFrame(st.session_state.saved_riders)[RIDERS_COLUMNS]
        st.dataframe(
            df_riders[["rider_id", "rider_name", "primary_goal", "inseam_cm"]],
            use_container_width=True,
            hide_index=True,
        )
        csv_bytes = df_riders.to_csv(index=False).encode("utf-8")
        st.download_button(
            label="Download Riders CSV (19 cols)",
            data=csv_bytes,
            file_name="riders_intake_export.csv",
            mime="text/csv",
            use_container_width=True,
        )
    else:
        st.caption("Submitted riders will appear here for review and CSV export.")


# ---------------------------------------------------------------------------
# Header & Progress Indicator
# ---------------------------------------------------------------------------
st.title("🚴 Rider Profile & Fit Intake")
st.caption("Maps directly to the `Riders` tab in `cycling-posture-coach-db`")

step_labels = [
    "1. Profile & Goals",
    "2. Body Measurements",
    "3. Mobility & Comfort",
    "4. Confirmation",
]
current_step = st.session_state.step
st.progress(current_step / 4, text=f"Step {current_step} of 4 — {step_labels[current_step - 1]}")
st.divider()

data = st.session_state.form_data


# ---------------------------------------------------------------------------
# STEP 1: Profile & Riding Goals
# ---------------------------------------------------------------------------
if current_step == 1:
    st.subheader("Step 1: Profile & Riding Goals")

    rider_name = st.text_input(
        "Full Name or Display Name *",
        value=data["rider_name"],
        placeholder="e.g., Alex M.",
        help="Used to label your posture reports and progress charts.",
    )

    col1, col2 = st.columns(2)
    with col1:
        age_years = st.number_input(
            "Age (years) *",
            min_value=10,
            max_value=100,
            step=1,
            value=int(data["age_years"]),
            help="Helps balance mobility expectations with comfort vs. aero targets.",
        )
    with col2:
        sex = st.selectbox(
            "Sex (optional)",
            options=SEX_OPTIONS,
            index=SEX_OPTIONS.index(data["sex"]),
            format_func=lambda x: "— Select —" if x == "" else x,
            help="Optional reference for anatomical proportions.",
        )

    experience_level = st.radio(
        "Cycling Experience Level *",
        options=EXPERIENCE_OPTIONS,
        index=EXPERIENCE_OPTIONS.index(data["experience_level"]),
        horizontal=True,
        help="Scales how aggressive optimal posture ranges should be.",
    )

    primary_goal = st.radio(
        "Primary Fit Goal *",
        options=GOAL_OPTIONS,
        index=GOAL_OPTIONS.index(data["primary_goal"]),
        horizontal=True,
        help="Sets your optimal torso and hip angle targets in Optimal_Benchmarks.",
    )

    weekly_hours = st.number_input(
        "Typical Riding Volume — hrs/week (optional)",
        min_value=0.0,
        max_value=40.0,
        step=0.5,
        value=data["weekly_hours"],
        placeholder="e.g., 6.5",
        help="Average hours per week over the past 4 weeks.",
    )

    st.write("")
    if st.button("Next: Body Measurements →", type="primary", use_container_width=True):
        if len(rider_name.strip()) < 2:
            st.error("Please enter a rider name (at least 2 characters).")
        else:
            data.update(
                {
                    "rider_name": rider_name,
                    "age_years": age_years,
                    "sex": sex,
                    "experience_level": experience_level,
                    "primary_goal": primary_goal,
                    "weekly_hours": weekly_hours,
                }
            )
            st.session_state.step = 2
            st.rerun()


# ---------------------------------------------------------------------------
# STEP 2: Body Measurements (Anthropometrics)
# ---------------------------------------------------------------------------
elif current_step == 2:
    st.subheader("Step 2: Body Measurements")

    unit_options = ["Metric (cm / kg)", "Imperial (in / lbs)"]
    unit_system = st.radio(
        "Measurement Units (stored automatically in cm / kg)",
        options=unit_options,
        index=unit_options.index(data["unit_system"]),
        horizontal=True,
    )
    # Reset raw numeric values if unit system switches so validation stays accurate
    if unit_system != data["unit_system"]:
        data["unit_system"] = unit_system
        for key in ["height_val", "inseam_val", "weight_val", "torso_val", "arm_val", "femur_val"]:
            data[key] = None
        st.rerun()

    is_imp = unit_system.startswith("Imperial")
    len_unit = "in" if is_imp else "cm"
    wt_unit = "lbs" if is_imp else "kg"

    col1, col2 = st.columns(2)
    with col1:
        height_val = st.number_input(
            f"Height ({len_unit}) *",
            min_value=47.0 if is_imp else 120.0,
            max_value=91.0 if is_imp else 230.0,
            step=0.5,
            value=data["height_val"],
            placeholder="70.0" if is_imp else "178.0",
            help="Stand barefoot with heels and back flat against a wall; measure floor to crown of head.",
        )
    with col2:
        inseam_val = st.number_input(
            f"Inseam Length ({len_unit}) *",
            min_value=21.5 if is_imp else 55.0,
            max_value=45.5 if is_imp else 115.0,
            step=0.5,
            value=data["inseam_val"],
            placeholder="33.0" if is_imp else "83.5",
            help="Barefoot, feet 15 cm apart. Pull a hardcover book firmly into crotch level against a wall; measure floor to top edge of book.",
        )

    # Live LeMond starting saddle height preview
    if inseam_val is not None:
        inseam_cm_preview = to_cm(inseam_val, is_imp)
        lemond_cm = round(inseam_cm_preview * 0.883, 1)
        st.info(
            f"**Normalized Inseam:** `{inseam_cm_preview} cm`  |  "
            f"**LeMond Starting Saddle Height (0.883×):** `{lemond_cm} cm` (bottom bracket center to saddle top)"
        )

    with st.expander("How to measure accurately", expanded=False):
        st.markdown(
            """
            - **Height:** Barefoot, heels and shoulders against a wall, looking straight ahead.
            - **Inseam (Book Method):** Stand barefoot with feet ~15 cm apart. Press a hardcover book firmly upward against the pubic bone (matching saddle pressure), square it to the wall, and measure from the floor to the top spine.
            - **Torso (optional):** Sit upright on a flat stool against a wall; measure from the seat surface to the sternal notch (top center of breastbone).
            - **Arm (optional):** Hold arm straight out gripping a pen vertically; measure from bony shoulder tip (acromion) to the pen center.
            - **Femur (optional):** Sit on a chair with knees bent 90° and back against the wall; measure horizontally from the wall to the front of your kneecap.
            """
        )

    with st.expander("Optional Detailed Anthropometrics", expanded=False):
        c1, c2 = st.columns(2)
        with c1:
            weight_val = st.number_input(
                f"Weight ({wt_unit})",
                min_value=66.0 if is_imp else 30.0,
                max_value=441.0 if is_imp else 200.0,
                step=0.5,
                value=data["weight_val"],
                placeholder="164.0" if is_imp else "74.5",
            )
            torso_val = st.number_input(
                f"Torso Length ({len_unit})",
                min_value=13.5 if is_imp else 35.0,
                max_value=35.5 if is_imp else 90.0,
                step=0.5,
                value=data["torso_val"],
                placeholder="24.0" if is_imp else "61.0",
            )
            femur_val = st.number_input(
                f"Femur Length ({len_unit})",
                min_value=9.5 if is_imp else 25.0,
                max_value=26.0 if is_imp else 65.0,
                step=0.5,
                value=data["femur_val"],
                placeholder="17.0" if is_imp else "43.0",
            )
        with c2:
            arm_val = st.number_input(
                f"Arm Length ({len_unit})",
                min_value=15.5 if is_imp else 40.0,
                max_value=37.5 if is_imp else 95.0,
                step=0.5,
                value=data["arm_val"],
                placeholder="25.0" if is_imp else "64.0",
            )
            shoe_size_eu = st.number_input(
                "Cycling Shoe Size (EU)",
                min_value=33.0,
                max_value=52.0,
                step=0.5,
                value=data["shoe_size_eu"],
                placeholder="43.0",
            )

    st.write("")
    back_col, next_col = st.columns(2)
    with back_col:
        if st.button("← Back", use_container_width=True):
            data.update(
                {
                    "height_val": height_val,
                    "inseam_val": inseam_val,
                    "weight_val": weight_val,
                    "torso_val": torso_val,
                    "arm_val": arm_val,
                    "femur_val": femur_val,
                    "shoe_size_eu": shoe_size_eu,
                }
            )
            st.session_state.step = 1
            st.rerun()
    with next_col:
        if st.button("Next: Mobility & Comfort →", type="primary", use_container_width=True):
            errors = []
            if height_val is None:
                errors.append("Height is required.")
            if inseam_val is None:
                errors.append("Inseam length is required.")
            elif height_val is not None and inseam_val >= height_val * 0.62:
                errors.append("Inseam looks unusually large relative to height—please double-check.")

            if errors:
                for err in errors:
                    st.error(err)
            else:
                data.update(
                    {
                        "height_val": height_val,
                        "inseam_val": inseam_val,
                        "weight_val": weight_val,
                        "torso_val": torso_val,
                        "arm_val": arm_val,
                        "femur_val": femur_val,
                        "shoe_size_eu": shoe_size_eu,
                    }
                )
                st.session_state.step = 3
                st.rerun()


# ---------------------------------------------------------------------------
# STEP 3: Mobility & Comfort Self-Check
# ---------------------------------------------------------------------------
elif current_step == 3:
    st.subheader("Step 3: Mobility & Comfort Self-Check")

    st.markdown("**Hamstring Flexibility Self-Test (Straight-Leg Toe Reach) ***")
    st.caption(
        "• **Low:** Fingertips stop above mid-shin *(automatically raises optimal torso angle by +4° to +5°)*  \n"
        "• **Moderate:** Fingertips reach ankles or brush toes  \n"
        "• **High:** Palms or knuckles rest comfortably on the floor"
    )
    hamstring_flexibility = st.radio(
        "Hamstring Flexibility *",
        options=FLEXIBILITY_OPTIONS,
        index=FLEXIBILITY_OPTIONS.index(data["hamstring_flexibility"]),
        horizontal=True,
        label_visibility="collapsed",
    )

    st.write("")
    st.markdown("**Hip Mobility Self-Test (Supine Knee-to-Chest — optional)**")
    st.caption(
        "Lying flat on your back, pull one knee to your chest keeping the opposite leg flat: "
        "**Low** = knee stops short or opposite thigh lifts; **Moderate** = approaches chest with mild stretch; **High** = meets chest comfortably."
    )
    hip_mobility = st.selectbox(
        "Hip Mobility (optional)",
        options=HIP_MOBILITY_OPTIONS,
        index=HIP_MOBILITY_OPTIONS.index(data["hip_mobility"]),
        format_func=lambda x: "— Not tested —" if x == "" else x,
        label_visibility="collapsed",
    )

    core_stability = st.selectbox(
        "Core Stability (1–5, forearm plank benchmark — optional)",
        options=CORE_OPTIONS,
        index=CORE_OPTIONS.index(data["core_stability"]),
        format_func=lambda x: (
            "— Not rated —"
            if x == ""
            else {
                1: "1 — <30s plank / heavy hand pressure on bars",
                2: "2 — 30–45s plank",
                3: "3 — 45–75s plank",
                4: "4 — 75–120s plank",
                5: "5 — >2 min plank / light hands on bars",
            }[x]
        ),
    )

    discomfort_areas = st.multiselect(
        "Current Discomfort Areas (select all that apply) *",
        options=DISCOMFORT_OPTIONS,
        default=data["discomfort_areas"],
        help="Choose 'None' if riding pain-free, or select specific regions to prioritize in your posture report.",
    )

    injury_history_notes = st.text_area(
        "Injury History & Fit Notes (optional)",
        value=data["injury_history_notes"],
        placeholder="e.g., Right ACL surgery 2023; 5mm leg length discrepancy",
        height=90,
    )

    st.write("")
    back_col, submit_col = st.columns(2)
    with back_col:
        if st.button("← Back", use_container_width=True):
            data.update(
                {
                    "hamstring_flexibility": hamstring_flexibility,
                    "hip_mobility": hip_mobility,
                    "core_stability": core_stability,
                    "discomfort_areas": discomfort_areas,
                    "injury_history_notes": injury_history_notes,
                }
            )
            st.session_state.step = 2
            st.rerun()

    with submit_col:
        if st.button("Save Rider Profile ✓", type="primary", use_container_width=True):
            if not discomfort_areas:
                st.error("Please select at least one option under Discomfort Areas (choose 'None' if pain-free).")
            elif "None" in discomfort_areas and len(discomfort_areas) > 1:
                st.error("Remove 'None' when selecting specific discomfort areas.")
            else:
                data.update(
                    {
                        "hamstring_flexibility": hamstring_flexibility,
                        "hip_mobility": hip_mobility,
                        "core_stability": core_stability,
                        "discomfort_areas": discomfort_areas,
                        "injury_history_notes": injury_history_notes,
                    }
                )

                local_ids = [r["rider_id"] for r in st.session_state.saved_riders]
                provisional_id = next_rider_id(local_ids)
                record = build_rider_record(data, provisional_id)

                sync_msg = "Saved locally in session (use sidebar to download CSV)."
                sync_ok = True

                if sync_mode == "Google Sheets (Service Account)":
                    sync_ok, sync_msg, assigned_id = append_via_gspread(record)
                    record["rider_id"] = assigned_id
                elif sync_mode == "Google Apps Script Webhook":
                    if st.session_state.apps_script_url.strip():
                        sync_ok, sync_msg, assigned_id = append_via_apps_script(
                            st.session_state.apps_script_url.strip(), record
                        )
                        record["rider_id"] = assigned_id
                    else:
                        sync_ok = False
                        sync_msg = "No Web App URL entered—saved locally only."

                st.session_state.saved_riders.append(record)
                st.session_state.last_submission = record
                st.session_state.last_sync_status = (sync_ok, sync_msg)
                st.session_state.step = 4
                st.rerun()


# ---------------------------------------------------------------------------
# STEP 4: Confirmation Screen
# ---------------------------------------------------------------------------
elif current_step == 4:
    record = st.session_state.last_submission
    sync_ok, sync_msg = st.session_state.last_sync_status

    st.success(f"Rider profile saved — Assigned ID: **{record['rider_id']}**")
    if sync_ok:
        st.info(sync_msg)
    else:
        st.warning(f"{sync_msg} Record is still available in the sidebar CSV export.")

    lemond_cm = round(float(record["inseam_cm"]) * 0.883, 1)
    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Rider ID", record["rider_id"])
    m2.metric("Primary Goal", record["primary_goal"])
    m3.metric("Inseam", f"{record['inseam_cm']} cm")
    m4.metric("LeMond Est.", f"{lemond_cm} cm")

    with st.expander("View 19-Column Database Payload (`Riders` row)", expanded=True):
        st.dataframe(
            pd.DataFrame([record])[RIDERS_COLUMNS],
            use_container_width=True,
            hide_index=True,
        )

    if st.button("Add Another Rider", type="primary", use_container_width=True):
        st.session_state.form_data = get_empty_form()
        st.session_state.step = 1
        st.rerun()
