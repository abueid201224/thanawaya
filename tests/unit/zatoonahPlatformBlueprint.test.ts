import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DATABASE_SCHEMA_SQL,
  DATABASE_SCHEMA_TABLES,
  EGYPTIAN_TRACKS_2026,
  OFFICIAL_RAG_PIPELINE,
  TECH_STACK_LAYERS,
  USER_FLOW_STEPS
} from '../../src/data/zatoonahPlatformBlueprint';

test('zatoonah blueprint covers all 3 Egyptian tracks (2026/2027) including Baccalaureate subjects', () => {
  const trackIds = EGYPTIAN_TRACKS_2026.map((t) => t.id).sort();
  assert.deepEqual(trackIds, ['literary', 'sci_bio', 'sci_math']);

  const totalQuestions = EGYPTIAN_TRACKS_2026.reduce((sum, track) => sum + track.targetQuestionPool, 0);
  assert.ok(totalQuestions >= 26000, `Total target pool (${totalQuestions}) must be >= 26,000`);

  for (const track of EGYPTIAN_TRACKS_2026) {
    assert.ok(track.coreSubjects.some((s) => s.isBaccalaureate), `Track ${track.id} must include Baccalaureate subject`);
    assert.ok(track.sampleChallenge.options.length === 4, `Track ${track.id} challenge must have 4 options`);
    assert.ok(
      track.sampleChallenge.options.some((o) => o.key === track.sampleChallenge.correctKey),
      `Track ${track.id} challenge correctKey must exist in options`
    );
  }
});

test('zatoonah SQL DDL defines core tables, +20 Egyptian phone check, and pgvector HNSW index', () => {
  assert.ok(DATABASE_SCHEMA_TABLES.length >= 6);
  for (const token of [
    'CREATE EXTENSION IF NOT EXISTS vector;',
    'CREATE TABLE tracks',
    'CREATE TABLE users',
    'CREATE TABLE otp_verifications',
    'CREATE TABLE subjects',
    'CREATE TABLE lessons',
    'CREATE TABLE curriculum_chunks',
    'CREATE TABLE question_bank',
    'CREATE TABLE quiz_challenges',
    'CREATE TABLE challenge_participants',
    'vector(768)',
    'hnsw',
    '+201[0125][0-9]{8}'
  ]) {
    assert.ok(DATABASE_SCHEMA_SQL.includes(token), `SQL DDL missing required token: ${token}`);
  }
});

test('zatoonah blueprint includes 5-step User Flow, Tech Stack, and 5-stage official RAG pipeline', () => {
  assert.equal(USER_FLOW_STEPS.length, 5);
  assert.ok(USER_FLOW_STEPS[0].egyptianCopyAr.includes('رقم موبايلك'));
  assert.ok(TECH_STACK_LAYERS.length >= 6);
  assert.equal(OFFICIAL_RAG_PIPELINE.length, 5);
});
