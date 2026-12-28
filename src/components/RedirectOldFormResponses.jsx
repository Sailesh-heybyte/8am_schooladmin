import { Navigate, useParams } from "react-router-dom";

export default function RedirectOldFormResponses() {
  // State management
  const { formId } = useParams();

  // UI rendering
  return (
    <Navigate
      to={formId ? `/create-forms/${formId}/responses` : "/create-forms"}
      replace
    />
  );
}
