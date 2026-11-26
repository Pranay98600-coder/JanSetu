import { useEffect, useState } from 'react';
import { AlertCircle, Image } from 'lucide-react';
import api from '../../services/api';

function OfficerComplaintAttachments({ complaintId }) {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const objectUrls = [];

    api.get(`/officer/complaints/${complaintId}/attachments`)
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error('Unexpected complaint attachment data received.');
        }

        return Promise.all(
          response.data.map((attachment) =>
            api.get(
              `/officer/complaints/${complaintId}/attachments/${attachment.id}/image`,
              { responseType: 'blob' },
            )
              .then((imageResponse) => {
                const imageUrl = URL.createObjectURL(imageResponse.data);
                if (!active) {
                  URL.revokeObjectURL(imageUrl);
                  return { ...attachment, imageUrl: null };
                }

                objectUrls.push(imageUrl);
                return { ...attachment, imageUrl };
              })
              .catch((imageError) => {
                console.error(
                  `Unable to load complaint attachment ${attachment.id}:`,
                  imageError,
                );
                return { ...attachment, imageUrl: null };
              }),
          ),
        );
      })
      .then((results) => {
        if (active) setAttachments(results);
      })
      .catch((requestError) => {
        console.error('Complaint attachment loading failed:', requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              'Unable to load complaint images.',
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
            Citizen-Submitted Images
          </h2>
          <p>Original photographs attached to this complaint.</p>
        </div>
      </div>

      {loading ? (
        <p className="officer-evidence-message" role="status">
          Loading complaint images...
        </p>
      ) : error ? (
        <div className="officer-evidence-error" role="alert">
          <AlertCircle size={18} />
          {error}
        </div>
      ) : attachments.length === 0 ? (
        <div className="officer-evidence-empty">
          <Image size={35} />
          <p>No images were attached to this complaint.</p>
        </div>
      ) : (
        <div className="officer-evidence-grid">
          {attachments.map((attachment) => (
            <article className="officer-evidence-item" key={attachment.id}>
              {attachment.imageUrl ? (
                <a
                  href={attachment.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="officer-evidence-image-link"
                  title="Open full image"
                >
                  <img
                    src={attachment.imageUrl}
                    alt={attachment.originalFileName || 'Complaint attachment'}
                  />
                </a>
              ) : (
                <div className="officer-evidence-image-failed">
                  Image unavailable
                </div>
              )}

              <div className="officer-evidence-info">
                <strong>
                  {attachment.originalFileName || 'Complaint image'}
                </strong>
                <span>Submitted: {formatDate(attachment.uploadedAt)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default OfficerComplaintAttachments;
