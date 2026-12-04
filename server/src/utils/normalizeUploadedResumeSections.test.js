import assert from 'node:assert/strict';
import { test } from 'node:test';
import mongoose from 'mongoose';
import Resume from '../models/Resume.model.js';
import { normalizeUploadedResumeSections } from './normalizeUploadedResumeSections.js';

test('converts string certifications into resume certification records', () => {
  const sections = normalizeUploadedResumeSections({
    certifications: [
      'AWS Certified Cloud Practitioner',
      ' AWS Generative AI (2025) ',
      { name: 'Cloud Architect', issuer: 'Example' },
    ],
  });

  assert.deepEqual(sections.certifications, [
    { name: 'AWS Certified Cloud Practitioner' },
    { name: 'AWS Generative AI (2025)' },
    { name: 'Cloud Architect', issuer: 'Example' },
  ]);
});

test('normalizes missing and malformed certification lists', () => {
  assert.deepEqual(normalizeUploadedResumeSections({}).certifications, []);
  assert.deepEqual(
    normalizeUploadedResumeSections({ certifications: 'Cloud Architect' }).certifications,
    [{ name: 'Cloud Architect' }]
  );
  assert.deepEqual(
    normalizeUploadedResumeSections({ certifications: [null, 42, ''] }).certifications,
    []
  );
});

test('rejects invalid parsed resume sections', () => {
  assert.throws(
    () => normalizeUploadedResumeSections(null),
    (error) => error.statusCode === 422
  );
});

test('normalized certification strings pass Resume schema validation', async () => {
  const sections = normalizeUploadedResumeSections({
    certifications: [
      'AWS Generative AI (2025): Practical exposure to AI-powered cloud application development.',
    ],
  });
  const resume = new Resume({
    userId: new mongoose.Types.ObjectId(),
    sections,
  });

  await assert.doesNotReject(resume.validate());
});
