import { useEffect, useState } from 'react';
import { ExternalLink, Image } from 'lucide-react';
import api from '../../services/api';

function OfficerEvidenceGallery({ complaintId }) {
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const objectUrls = [];

    api.get(`/officer/complaints/${complaintId}/evidence`)
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error('Unexpected resolution evidence data received.');
        }

        return Promise.all(
          response.data.map((item) =>
            api.get(
              `/officer/complaints/${complaintId}/evidence/${item.id}/image`,
              { responseType: 'blob' },
            )
              .then((imageResponse) => {
                const imageUrl = URL.createObjectURL(imageResponse.data);
                if (!active) {
                  URL.revokeObjectURL(imageUrl);
                  return { ...item, imageUrl: null };
                }

                objectUrls.push(imageUrl);
                return { ...item, imageUrl };
              })
              .catch((imageError) => {
                console.error(
                  `Unable to load evidence image ${item.id}:`,
                  imageError,
                );
                return { ...item, imageUrl: null };
              }),
          ),
        );
      })
      .then((results) => {
        if (active) setEvidence(results);
      })
      .catch((requestError) => {
        console.error('Evidence loading failed:', requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load resolution evidence.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [complaintId]);

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable';

    return parsedDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <section className="officer-evidence-gallery">
      <div className="officer-evidence-heading">
        <div>
          <h2>
            <Image size={21} />
            Resolution Evidence
          </h2>
          <p>Photographs and remarks submitted for resolution.</p>
        </div>
      </div>

      {loading ? (
        <p className="officer-evidence-message" role="status">
          Loading resolution evidence...
        </p>
      ) : error ? (
        <div className="officer-evidence-error" role="alert">
          {error}
        </div>
      ) : evidence.length === 0 ? (
        <div className="officer-evidence-empty">
          <Image size={35} />
          <p>No resolution evidence uploaded yet.</p>
        </div>
      ) : (
        <div className="officer-evidence-grid">
          {evidence.map((item) => (
            <article className="officer-evidence-item" key={item.id}>
              {item.imageUrl ? (
                <a
                  href={item.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="officer-evidence-image-link"
                  title="Open full image"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.originalFileName || 'Resolution evidence'}
                  />
                  <span>
                    <ExternalLink size={17} />
                  </span>
                </a>
              ) : (
                <div className="officer-evidence-image-failed">
                  Image unavailable
                </div>
              )}

              <div className="officer-evidence-info">
                <strong>
                  {item.originalFileName || 'Resolution photograph'}
                </strong>
                <p>{item.description || 'No description provided.'}</p>
                <span>Uploaded: {formatDate(item.uploadedAt)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default OfficerEvidenceGallery;
