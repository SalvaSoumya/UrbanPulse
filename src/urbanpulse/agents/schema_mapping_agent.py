from dataclasses import dataclass, asdict
from typing import Dict, List, Optional


@dataclass
class MappingResult:
    source_column: str
    canonical_column: Optional[str]
    status: str  # "mapped" | "uncertain" | "unmapped"
    match_type: str  # "exact" | "alias" | "uncertain" | "unmapped"
    confidence: float
    reason: str
    needs_approval: bool = False
    is_approved: bool = False
    requires_approval: bool = False

    def __post_init__(self):
        if self.needs_approval and not self.requires_approval:
            self.requires_approval = True
        elif self.requires_approval and not self.needs_approval:
            self.needs_approval = True


class SchemaMappingAgent:
    """
    Semantic Schema Mapping Agent.
    Identifies column equivalents using explicit aliases, data types, and confidence scores.
    Never silently guesses ambiguous mappings; requires user approval for uncertain matches.
    """

    ALIASES: Dict[str, List[str]] = {
        "crash_record_id": [
            "crash_record_id",
            "incident_id",
            "event_id",
            "report_id",
        ],
        "crash_date": [
            "crash_date",
            "incident_date",
            "timestamp",
            "datetime",
            "collision_date",
        ],
        "latitude": [
            "latitude",
            "lat",
            "y_coord",
        ],
        "longitude": [
            "longitude",
            "lon",
            "lng",
            "x_coord",
        ],
        "weather_condition": [
            "weather_condition",
            "weather",
            "weather_desc",
        ],
        "lighting_condition": [
            "lighting_condition",
            "lighting",
            "light_condition",
        ],
        "posted_speed_limit": [
            "posted_speed_limit",
            "speed_limit",
            "legal_speed",
        ],
        "injuries_total": [
            "injuries_total",
            "total_injuries",
            "injury_count",
            "num_injuries",
        ],
        "injuries_fatal": [
            "injuries_fatal",
            "fatal_injuries",
            "fatalities",
            "deaths",
        ],
        "date": [
            "date",
            "observation_date",
            "day",
            "record_date",
        ],
        "precipitation_mm": [
            "precipitation_mm",
            "precip_mm",
            "precipitation",
            "prcp",
            "rainfall_mm",
        ],
        "temperature_max_c": [
            "temperature_max_c",
            "temp_max_c",
            "tmax",
            "max_temp",
        ],
        "temperature_min_c": [
            "temperature_min_c",
            "temp_min_c",
            "tmin",
            "min_temp",
        ],
        "average_wind_speed_m_s": [
            "average_wind_speed_m_s",
            "wind_speed_m_s",
            "awnd",
            "avg_wind",
        ],
        "pm25_ug_m3": [
            "pm25_ug_m3",
            "pm25",
            "pm2_5",
            "particulate_matter_25",
        ],
    }

    # Potential heuristic candidate keywords for uncertain matches
    UNCERTAIN_CANDIDATE_KEYWORDS = {
        "speed": "posted_speed_limit",
        "injury": "injuries_total",
        "hurt": "injuries_total",
        "fatal": "injuries_fatal",
        "rain": "precipitation_mm",
        "snow": "precipitation_mm",
        "temp": "temperature_max_c",
        "wind": "average_wind_speed_m_s",
        "pm": "pm25_ug_m3",
        "air": "pm25_ug_m3",
    }

    def __init__(self):
        self.exact_lookup = {
            canonical.casefold(): canonical
            for canonical in self.ALIASES.keys()
        }
        self.alias_lookup = {
            alias.casefold(): canonical
            for canonical, aliases in self.ALIASES.items()
            for alias in aliases
        }
        # Stores user decisions: {source_col: {"canonical": str, "approved": bool}}
        self._user_approvals: Dict[str, Dict[str, any]] = {}

    def approve_mapping(self, source_column: str, canonical_column: str) -> dict:
        self._user_approvals[source_column] = {
            "canonical": canonical_column,
            "approved": True,
        }
        return {
            "source_column": source_column,
            "canonical_column": canonical_column,
            "status": "approved",
            "match_type": "user_approved",
            "confidence": 1.0,
            "reason": "Explicitly approved by user.",
            "needs_approval": False,
            "requires_approval": False,
            "is_approved": True,
        }

    def reject_mapping(self, source_column: str) -> dict:
        self._user_approvals[source_column] = {
            "canonical": None,
            "approved": False,
        }
        return {
            "source_column": source_column,
            "canonical_column": None,
            "status": "rejected",
            "match_type": "user_rejected",
            "confidence": 0.0,
            "reason": "Rejected by user review.",
            "needs_approval": False,
            "requires_approval": False,
            "is_approved": False,
        }

    def map_columns(self, columns: List[str]) -> List[dict]:
        results: List[MappingResult] = []

        for raw_col in columns:
            cleaned = raw_col.strip()
            folded = cleaned.casefold()

            # Check if user already made an explicit decision
            if cleaned in self._user_approvals:
                decision = self._user_approvals[cleaned]
                if decision["approved"] and decision["canonical"]:
                    results.append(
                        MappingResult(
                            source_column=cleaned,
                            canonical_column=decision["canonical"],
                            status="mapped",
                            match_type="user_approved",
                            confidence=1.0,
                            reason="Explicitly approved by user.",
                            needs_approval=False,
                            is_approved=True,
                        )
                    )
                    continue
                else:
                    results.append(
                        MappingResult(
                            source_column=cleaned,
                            canonical_column=None,
                            status="unmapped",
                            match_type="user_rejected",
                            confidence=0.0,
                            reason="Rejected by user review.",
                            needs_approval=False,
                            is_approved=False,
                        )
                    )
                    continue

            # 1. Exact canonical match
            if folded in self.exact_lookup:
                canonical = self.exact_lookup[folded]
                results.append(
                    MappingResult(
                        source_column=cleaned,
                        canonical_column=canonical,
                        status="mapped",
                        match_type="exact",
                        confidence=1.0,
                        reason="Exact match with canonical target field.",
                        needs_approval=False,
                        is_approved=True,
                    )
                )
                continue

            # 2. Approved dictionary alias
            if folded in self.alias_lookup:
                canonical = self.alias_lookup[folded]
                results.append(
                    MappingResult(
                        source_column=cleaned,
                        canonical_column=canonical,
                        status="mapped",
                        match_type="alias",
                        confidence=0.95,
                        reason=f"Matched approved dictionary alias for '{canonical}'.",
                        needs_approval=False,
                        is_approved=True,
                    )
                )
                continue

            # 3. Uncertain match via heuristic keyword check
            uncertain_target = None
            for kw, target_col in self.UNCERTAIN_CANDIDATE_KEYWORDS.items():
                if kw in folded:
                    uncertain_target = target_col
                    break

            if uncertain_target:
                results.append(
                    MappingResult(
                        source_column=cleaned,
                        canonical_column=uncertain_target,
                        status="uncertain",
                        match_type="uncertain",
                        confidence=0.65,
                        reason=f"Candidate keyword match for '{uncertain_target}'. Requires human approval.",
                        needs_approval=True,
                        is_approved=False,
                    )
                )
                continue

            # 4. Unmapped
            results.append(
                MappingResult(
                    source_column=cleaned,
                    canonical_column=None,
                    status="unmapped",
                    match_type="unmapped",
                    confidence=0.0,
                    reason="No approved alias found.",
                    needs_approval=False,
                    is_approved=False,
                )
            )

        return [asdict(r) for r in results]
