import { gen } from './helpers.js';

const oracleCareerJobAlive = (_meta, { textN, via }) => via === 'tab'
  && textN.length >= 80
  && /\b(?:apply|job description|job details|responsibilities|qualifications|requisition|candidatura|descricao da vaga|responsabilidades|qualificacoes)\b/.test(textN);

export const JOB_PLATFORMS = [
  gen('oracle-hcm-careers', 'Oracle Cloud HCM Careers', 'site', [], {
    match: (url) => /(^|\.)oraclecloud\.com$/i.test(url.hostname)
      && /^\/hcmUI\/CandidateExperience\/[^/]+\/sites\/[^/]+\/job\/\d+\/?$/i.test(url.pathname),
    needsBrowser: true,
    requireAlive: true,
    alive: oracleCareerJobAlive,
  }),
];
