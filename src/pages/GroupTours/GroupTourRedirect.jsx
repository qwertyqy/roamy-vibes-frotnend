import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getDepartureDetail } from "../../services/departure.service";
import Loader from "../../components/common/Loader";

export default function GroupTourRedirect() {
  const { departureId } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!departureId) {
      navigate("/group-tours", { replace: true });
      return;
    }

    getDepartureDetail(departureId)
      .then((data) => {
        if (data?.package?.slug) {
          navigate(`/packages/${data.package.slug}?departure=${departureId}`, { replace: true });
        } else {
          navigate("/group-tours", { replace: true });
        }
      })
      .catch((err) => {
        console.error("Failed to redirect to departure package:", err);
        setError(true);
        setTimeout(() => navigate("/group-tours", { replace: true }), 1500);
      });
  }, [departureId, navigate]);

  if (error) {
    return (
      <div className="container section" style={{ textAlign: "center", padding: "60px 20px" }}>
        <p className="muted">Departure not found. Redirecting to Group Tours...</p>
      </div>
    );
  }

  return (
    <div className="container section" style={{ textAlign: "center", padding: "60px 20px" }}>
      <Loader />
      <p className="muted" style={{ marginTop: 12 }}>Loading departure details...</p>
    </div>
  );
}
