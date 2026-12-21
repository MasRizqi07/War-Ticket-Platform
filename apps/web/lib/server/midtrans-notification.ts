import { midtransNotificationSchema, uuidSchema } from '@war-ticket/contracts'
import { DomainError } from '@war-ticket/domain'
import { MidtransClient, resolveMidtransPaymentStatus, verifyMidtransSignature } from '@war-ticket/payments'
import { apiError, parseJson } from './api'
import { edgeCheckoutRepository, paymentRepository, serverlessCheckoutService } from './runtime'

export async function handleNotification(request: Request, routeOrderId?: string): Promise<Response> {
  try {
    const notification = await parseJson(request, midtransNotificationSchema)
    const repository = paymentRepository()
    const context = await repository.getNotificationContext(notification.order_id)
    if (!verifyMidtransSignature(notification, context.serverKey) || notification.merchant_id !== context.merchantId) {
      throw new DomainError('FORBIDDEN', 'Invalid payment notification')
    }
    if (Number(notification.gross_amount) !== context.amount) {
      throw new DomainError('CONFLICT', 'Payment amount differs from the order')
    }
    if (routeOrderId !== undefined && (!context.isEdge || uuidSchema.parse(routeOrderId) !== context.edgeOrderId)) {
      throw new DomainError('VALIDATION_ERROR', 'Order does not match the payment')
    }
    if (!context.isEdge) {
      await repository.applyNotification(notification)
      return Response.json({ accepted: true })
    }
    const edge = edgeCheckoutRepository()
    const { edgeOrderId: orderId, eventId, userId, tierId, quantity, amount } = context
    await edge.recordNotification(orderId, notification)
    let orderStatus = context.status
    if (context.status !== 'PAID' && context.status !== 'PAYMENT_REVIEW_REQUIRED') {
      const { paymentStatus, transactionId, statusCode } = await resolveMidtransPaymentStatus({
        notification, expectedAmount: amount, providerOrderId: notification.order_id,
        client: new MidtransClient(context.serverKey, context.production),
      })
      const success = paymentStatus === 'SUCCEEDED' && statusCode === '200'
      if (success || ['DENIED', 'CANCELLED', 'EXPIRED'].includes(paymentStatus)) {
        const result = await serverlessCheckoutService().finalizeHold({
          eventId, tierId, userId, orderId, outcome: success ? 'SUCCESS' : 'FAILURE',
        })
        if ((success && (result === 'ALREADY_RELEASED' || context.status !== 'HELD')) ||
            (!success && result === 'ALREADY_SUCCESS')) {
          await edge.markReviewRequired(orderId, transactionId)
          orderStatus = 'PAYMENT_REVIEW_REQUIRED'
        } else if (success) {
          orderStatus = await edge.markPaid({
            orderId, userId, eventId, tierId, quantity, amount, status: 'HELD', providerOrderId: notification.order_id,
          }, transactionId)
        } else if (context.status === 'HELD') {
          await edge.markFailed(orderId, transactionId)
          orderStatus = 'FAILED'
        }
      }
    }
    await edge.markNotificationProcessed(orderId, notification)
    return Response.json(routeOrderId ? { accepted: true, orderId, orderStatus } : { accepted: true })
  } catch (error) {
    return apiError(error, request)
  }
}
