import {
  AI_FEATURES_SHARED_DATA,
  PRIVACY_POLICY_LABEL,
  PRIVACY_POLICY_URL,
} from "./copy"

export function AiFeaturesSharedData() {
  return (
    <ul data-slot="ai-features-shared-data">
      {AI_FEATURES_SHARED_DATA.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export function PrivacyPolicyLink() {
  return (
    <a href={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer noopener">
      {PRIVACY_POLICY_LABEL}
    </a>
  )
}
