// core/ids.ts
/** @internal generate unique id for temporary slack segments */
let SLACK_SEQ = 0;

export function slackId(tag: 'HEAD' | 'TAIL'): string {
  return `SLACK_${tag}_${SLACK_SEQ++}`;
}
