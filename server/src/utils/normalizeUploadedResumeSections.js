const normalizeCertification = (certification) => {
  if (typeof certification === 'string') {
    const name = certification.trim();
    return name ? { name } : null;
  }

  if (!certification || typeof certification !== 'object' || Array.isArray(certification)) {
    return null;
  }

  return certification;
};

export const normalizeUploadedResumeSections = (sections) => {
  if (!sections || typeof sections !== 'object' || Array.isArray(sections)) {
    const error = new Error('The resume could not be parsed into valid sections. Please try again.');
    error.statusCode = 422;
    throw error;
  }

  const rawCertifications = sections.certifications;
  const certifications = Array.isArray(rawCertifications)
    ? rawCertifications
    : rawCertifications == null || rawCertifications === ''
      ? []
      : [rawCertifications];

  return {
    ...sections,
    certifications: certifications.map(normalizeCertification).filter(Boolean),
  };
};
