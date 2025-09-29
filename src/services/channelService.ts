type ChannelStatus = 'idle' | 'connected' | 'unavailable';

interface Channel {
    id: string;
    priority: number;
    status: ChannelStatus;
    connect: () => Promise<void>;
    check: () => Promise<boolean>;
    disconnect: () => Promise<void>;
    send: (data: any) => Promise<any>;
}

interface ChannelEvent {
    type: 'statusChange' | 'switch' | 'error';
    channelId?: string;
    status?: ChannelStatus;
    from?: string;
    to?: string;
    error?: any;
}

class Buffer {
    data: any[];
    constructor() {
        this.data = [];
    }
    add(item: any) {
        this.data.push(item);
    }
    flush() {
        const d = [...this.data];
        this.data = [];
        return d;
    }
}

class ChannelService {
    channels: Channel[];
    activeChannel: Channel | null;
    buffer: Buffer;
    listeners: Array<(event: ChannelEvent) => void>;
    checking: boolean;

    constructor(channels: Channel[]) {
        this.channels = channels.sort((a, b) => a.priority - b.priority);
        this.activeChannel = null;
        this.buffer = new Buffer();
        this.listeners = [];
        this.checking = false;
    }

    onEvent(listener: (event: ChannelEvent) => void) {
        this.listeners.push(listener);
    }

    emit(event: ChannelEvent) {
        this.listeners.forEach(l => l(event));
    }

    async start() {
        await this.switchToAvailable();
        setInterval(() => this.checkUnavailable(), 5000);
    }

    async switchToAvailable() {
        if (this.activeChannel) {
        await this.activeChannel.disconnect();
        this.activeChannel.status = 'idle';
        }
        for (const ch of this.channels) {
            if (ch.status === 'idle') {
                try {
                    await ch.connect();
                    ch.status = 'connected';
                    this.activeChannel = ch;
                    this.emit({ type: 'switch', from: '', to: ch.id });
                    this.emit({ type: 'statusChange', channelId: ch.id, status: 'connected' });
                    return;
                } catch (e) {
                    ch.status = 'unavailable';
                    this.emit({ type: 'error', channelId: ch.id, error: e });
                }
            }
        }
        this.activeChannel = null;
    }

    async monitor() {
        if (this.checking) return;
        this.checking = true;
        if (this.activeChannel) {
            const ok = await this.activeChannel.check();
            if (!ok) {
                this.activeChannel.status = 'unavailable';
                this.emit({ type: 'statusChange', channelId: this.activeChannel.id, status: 'unavailable' });
                await this.switchToAvailable();
            }
        }
        this.checking = false;
    }

    async checkUnavailable() {
        for (const ch of this.channels) {
            if (ch.status === 'unavailable') {
                const ok = await ch.check();
                if (ok) {
                    ch.status = 'idle';
                    this.emit({ type: 'statusChange', channelId: ch.id, status: 'idle' });
                }
            }
        }
    }

    async send(data: any) {
        if (this.activeChannel && this.activeChannel.status === 'connected') {
            try {
                const response = await this.activeChannel.send(data);
                console.log('Response:', response);
                console.log('Sending data:', data);
            } catch (e) {
                this.buffer.add(data);
                await this.switchToAvailable();
            }
        } else {
            this.buffer.add(data);
        }
    }

    async tryRestore(channelId: string) {
        const ch = this.channels.find(c => c.id === channelId);
        if (ch && ch.status === 'unavailable') {
            const ok = await ch.check();
            if (ok) {
                ch.status = 'idle';
                this.emit({ type: 'statusChange', channelId: ch.id, status: 'idle' });
            }
        }
    }
}

export default ChannelService