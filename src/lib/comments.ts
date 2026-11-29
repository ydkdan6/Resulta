export type CommentRole = 'teacher' | 'principal';

type ScoreBand = 'excellent' | 'veryGood' | 'credit' | 'pass' | 'needsSupport';

const TEACHER_COMMENTS: Record<ScoreBand, string[]> = {
  excellent: [
    'An excellent result. Keep up the good work.',
    'Outstanding academic performance this term. Stay focused and disciplined.',
    'A brilliant performance across your subjects. Keep aiming higher.',
    'Very impressive result. Your dedication to your studies is commendable.',
    'A top-notch performance. Maintain this momentum next term.',
    'Exceptional work this term. Continue to set a great example for your peers.',
  ],
  veryGood: [
    'A very good result. With a little more effort, you will reach the top.',
    'Commendable performance this term. Keep working hard.',
    'Good progress shown across your subjects. Stay consistent.',
    'A solid performance. Put in extra effort next term for an even better grade.',
    'Well done this term. You have the potential to achieve distinction.',
    'A pleasing result. Keep up your positive attitude toward learning.',
  ],
  credit: [
    'A fair result, though you can do much better with more focus.',
    'Good effort, but there is room for improvement in your weaker subjects.',
    'Satisfactory performance. Dedicate more time to revision next term.',
    'You performed fairly well. Greater consistency will boost your average.',
    'An encouraging effort. Stay attentive in class and complete all assignments.',
    'Average performance. Work harder next term to move into the upper tier.',
  ],
  pass: [
    'A pass result. You need to sit up and take your studies more seriously.',
    'Below your full potential. Spend more time studying and ask questions in class.',
    'Fairly weak performance. Consistent daily revision is strongly advised.',
    'You can do better than this. Reduce distractions and focus on your books.',
    'A marginal pass. Extra coaching and regular practice are needed next term.',
    'Needs more seriousness. Make a study timetable and stick to it.',
  ],
  needsSupport: [
    'A weak result. Urgent improvement and extra academic support are required.',
    'Poor performance this term. Please dedicate much more time to your studies.',
    'Needs serious attention. Parents and teachers should work closely to support you.',
    'Below expectation. Regular attendance, classwork, and extra lessons are essential.',
    'A disappointing result, but do not give up. Seek help early next term.',
    'Requires immediate academic intervention and consistent daily study.',
  ],
};

const PRINCIPAL_COMMENTS: Record<ScoreBand, string[]> = {
  excellent: [
    'An outstanding result. Keep up the exemplary standard.',
    'Excellent performance. The school is proud of your achievement.',
    'A remarkable result. Continue to be a shining example.',
    'Superb academic standing. Maintain your discipline and focus.',
    'Distinguished performance this term. Keep striving for excellence.',
    'Bravo! An impressive result worthy of commendation.',
  ],
  veryGood: [
    'A very good result. Keep pushing for excellence.',
    'Well done. A little more effort will place you at the very top.',
    'Commendable performance. Stay focused and disciplined.',
    'A good result. We look forward to an even stronger showing next term.',
    'Pleasing performance. Continue to work diligently.',
    'Good work this term. Aim higher next term.',
  ],
  credit: [
    'A fair result. You are capable of much better performance.',
    'Satisfactory, but greater effort is needed next term.',
    'A moderate performance. Stay focused and avoid distractions.',
    'Good attempt. Improve your study habits for stronger results.',
    'Fairly good. More dedication will yield better grades.',
    'An average result. Strive for excellence next term.',
  ],
  pass: [
    'A weak pass. Much more seriousness is expected next term.',
    'Below standard. You must work harder to improve your grades.',
    'Needs improvement. Take your academic work more seriously.',
    'A marginal result. Extra effort and discipline are required.',
    'You can do better. Focus on your studies and seek help where needed.',
    'Unsatisfactory progress. Sit up next term.',
  ],
  needsSupport: [
    'Poor result. Parents are advised to monitor study habits closely.',
    'Needs urgent academic attention and extra support.',
    'Very weak performance. Serious commitment is required next term.',
    'Below expectation. Must attend extra classes and improve.',
    'A concerning result. Close supervision at home and school is needed.',
    'Requires immediate improvement. Do not relent—work harder next term.',
  ],
};

function getBand(average: number): ScoreBand {
  if (average >= 70) return 'excellent';
  if (average >= 60) return 'veryGood';
  if (average >= 50) return 'credit';
  if (average >= 40) return 'pass';
  return 'needsSupport';
}

function deterministicHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface GenerateCommentOptions {
  studentId?: string;
  weakestSubject?: { name: string; score: number } | null;
  previousAverage?: number | null;
}

/**
 * Deterministically picks a respectful, encouraging Nigerian secondary school comment
 * for the given role and average score.
 */
export function generateComment(
  role: CommentRole,
  average: number,
  studentName?: string,
  options?: GenerateCommentOptions
): string {
  const band = getBand(average);
  const bank = role === 'teacher' ? TEACHER_COMMENTS[band] : PRINCIPAL_COMMENTS[band];
  const seed = `${options?.studentId || studentName || 'student'}:${role}:${band}`;
  const index = deterministicHash(seed) % bank.length;
  let comment = bank[index];

  if (options?.previousAverage !== null && options?.previousAverage !== undefined) {
    if (average - options.previousAverage >= 3) {
      comment += ' Good improvement compared to last term.';
    }
  }

  if (options?.weakestSubject && options.weakestSubject.score < 40) {
    comment += ` Pay extra attention to ${options.weakestSubject.name}.`;
  }

  return comment;
}
