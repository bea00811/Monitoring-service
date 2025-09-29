import React, { useEffect } from 'react';
import ChannelService from '../services/channelService';



// Пример использования в компоненте React


const channelService = new ChannelService([
    {
        id: "1",
        priority: 1,
        status: "idle",
        connect: () => Promise.resolve(),
        check: () => Promise.resolve(true),
        disconnect: () => Promise.resolve(),
        send: (data: any) => Promise.resolve({ message: 'Sent successfully' }),
    },
    {
        id: "2",
        priority: 2,
        status: "idle",
        connect: () => Promise.resolve(),
        check: () => Promise.resolve(true),
        disconnect: () => Promise.resolve(),
        send: (data: any) => Promise.resolve({ message: 'Sent successfully' }),
    },
]);

channelService.onEvent((event) => {
    switch (event.type) {
        case 'statusChange':
            console.log(`Channel ${event.channelId}: ${event.status}`);
            break;
        case 'switch':
            console.log(`Switched: ${event.from} → ${event.to}`);
            break;
        case 'error':
            console.error(`Channel ${event.channelId} error:`, event.error);
            break;
    }
});

export const MonitoringDemo: React.FC = () => {
    useEffect(() => {
        channelService.start().then(() => {
            console.log(channelService.channels);
        });

        setTimeout(() => {
            channelService.send({ message: "Hello World!" });
        }, 1000);
    }, []);

    return <div>Сервис мониторинга каналов запущен (смотри консоль)</div>;
};



