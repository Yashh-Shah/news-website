const cron = require('node-cron');
const { runAggregation } = require('./aggregator');

let scheduledJob = null;

function initScheduler() {
  console.log('[Scheduler] Initializing 15-minute background aggregation cron task...');

  scheduledJob = cron.schedule('*/15 * * * *', async () => {
    console.log('[Scheduler] Automated 15-minute cron job triggered.');
    try {
      const result = await runAggregation();
      console.log(`[Scheduler] Cron run finished. Added ${result.totalAdded} new articles.`);
    } catch (err) {
      console.error('[Scheduler] Cron aggregation failed:', err.message);
    }
  });

  console.log('[Scheduler] Cron task active (running every 15 minutes).');
}

function stopScheduler() {
  if (scheduledJob) {
    scheduledJob.stop();
    console.log('[Scheduler] Cron task stopped.');
  }
}

module.exports = {
  initScheduler,
  stopScheduler
};
