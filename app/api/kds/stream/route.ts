import { NextResponse } from 'next/server';
import { kdsEventEmitter } from '@/services/kds.service';
import { authenticateRequest } from '@/services/auth.middleware';

export async function GET(req: Request) {
  try {
    // Authenticate and restrict access to relevant roles
    authenticateRequest(req, ['ADMIN', 'STAFF', 'WAITER', 'KITCHEN_STAFF']);

    let onCreated: (order: any) => void;
    let onUpdated: (order: any) => void;
    let pingInterval: NodeJS.Timeout;

    const stream = new ReadableStream({
      start(controller) {
        const sendEvent = (event: string, data: any) => {
          try {
            controller.enqueue(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
          } catch (e) {
            // Controller might be closed
          }
        };

        // Initial connection handshake
        sendEvent('connected', { timestamp: new Date().toISOString() });

        // Event callbacks
        onCreated = (order: any) => {
          sendEvent('order_created', order);
        };

        onUpdated = (order: any) => {
          sendEvent('order_updated', order);
        };

        // Bind event listeners
        kdsEventEmitter.on('order_created', onCreated);
        kdsEventEmitter.on('order_updated', onUpdated);

        // Keep-alive pings (every 25 seconds) to avoid stream timeouts on proxies/gateways
        pingInterval = setInterval(() => {
          sendEvent('ping', { active: true });
        }, 25000);
      },
      cancel() {
        // Clean up listeners and timers when client disconnects
        if (onCreated) {
          kdsEventEmitter.off('order_created', onCreated);
        }
        if (onUpdated) {
          kdsEventEmitter.off('order_updated', onUpdated);
        }
        if (pingInterval) {
          clearInterval(pingInterval);
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: error.message.includes('Forbidden') ? 403 : 401 });
  }
}
