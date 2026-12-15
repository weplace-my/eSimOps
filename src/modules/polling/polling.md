## Why I chose webhooks for this assessment

I chose webhooks because I can test the same flow without connecting a real Shopee or Lazada account. Our backend provides an endpoint, and the mock purchase or mock refund sends a sample event to it. The webhook handler then passes the event to the order service to save the change.

This is closer to how a marketplace integration works than creating an order directly in the order controller. It also lets me demonstrate both order and refund events in the assessment.

## How polling could help in production

A webhook can be delayed or missed, so in production I would consider adding polling as a backup. A scheduled job in our app could periodically ask Shopee and Lazada for recent order and refund updates, then compare them with our database and fill in anything missing.

The job could run inside Node.js or through an external scheduler such as crontab. To avoid duplicate orders, each update should be matched using the marketplace's order reference.

For this assessment, the mock webhook is enough to demonstrate the event flow. Real platform connections and the polling backup can be added later.
