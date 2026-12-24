import type { DiagnosticFaqItem } from "@/components/ui/DiagnosticFaqSection";

export interface BufferbloatStepItem {
    position: number;
    name: string;
    text: string;
}

export const BUFFERBLOAT_HOWTO_STEPS: BufferbloatStepItem[] = [
    {
        position: 1,
        name: "Pause heavy background downloads",
        text: "Pause active OS updates, cloud backups, or 4K streams on other devices so results isolate your router's queue behavior cleanly.",
    },
    {
        position: 2,
        name: "Run the loaded latency test",
        text: "Click 'Start Bufferbloat Test' to measure your idle baseline ping, saturate download and upload streams, and track real-time ping spikes.",
    },
    {
        position: 3,
        name: "Check your A+ to F grade and added delay",
        text: "Review your Bufferbloat Grade (A+ to F). Adding more than +60 ms under load (Grade C, D or F) points to router buffer queueing.",
    },
    {
        position: 4,
        name: "Enable SQM or QoS limits on your router",
        text: "Enable Smart Queue Management (CAKE or FQ-CoDel) in router settings, or cap QoS download/upload limits to 90–95% of plan speed.",
    },
];

export const BUFFERBLOAT_FAQS: DiagnosticFaqItem[] = [
    {
        q: "Why does my bufferbloat result change between runs or browsers?",
        a: "A browser test only finds bufferbloat if it fills your line. On some runs the test cannot reach your full plan speed, and then no delay builds up and the grade looks too good: compare the measured speed with your plan. Browsers also handle many downloads at once in their own ways, which can add a little delay inside the browser itself. For the most reliable result, close other tabs and downloads, run the test two or three times, and trust the run where the speed is closest to your plan.",
    },
    {
        q: "What exactly is bufferbloat?",
        a: "Bufferbloat is excess latency and ping jitter caused by oversized packet queues inside your router or ISP modem. When large downloads or uploads max out your bandwidth, tiny real-time packets wait behind bulky transfers instead of moving right away, causing sudden lag spikes in games and stuttering video calls.",
    },
    {
        q: "Why do I still lag on 500 Mbps or 1 Gbps fiber internet?",
        a: "Raw Mbps speed measures total bandwidth capacity, while ping measures reaction time. Without active queue management, a single game patch download or cloud backup can still fill unmanaged modem buffers on fast fiber and spike round-trip ping from 10 ms to over 150 ms.",
    },
    {
        q: "What is a good bufferbloat test score?",
        a: "An A grade (+0 to 5 ms increase under load) is ideal for competitive gaming and smooth 4K calls. A B grade (+6 to 30 ms increase) handles daily calls and streaming well. Grades C, D, and F indicate moderate to severe bufferbloat where router SQM or QoS tuning helps.",
    },
    {
        q: "How does bufferbloat cause lag spikes and desync in Valorant, League of Legends, or CS2?",
        a: "Competitive games like Valorant, League of Legends, CS2, and Fortnite rely on small, rapid UDP packets. When bufferbloat builds up in your router queue during another device's download or upload, game packets get delayed out of rhythm—showing up as sudden ping spikes, packet delay variation, hit-registration desync, or rubberbanding.",
    },
    {
        q: "What is the difference between unloaded idle ping and loaded latency?",
        a: "Idle (unloaded) latency measures ping while your internet connection is quiet. Loaded latency measures ping while your download or upload pipe is running at full capacity. The difference (+ms delta) is your exact bufferbloat score.",
    },
    {
        q: "What is Smart Queue Management (SQM) and how do I fix bufferbloat on my router?",
        a: "Smart Queue Management (algorithms such as CAKE or FQ-CoDel in OpenWrt, pfSense, OPNsense, UniFi, or AsusWRT-Merlin) paces traffic so interactive game and voice packets skip ahead of bulk transfers. If your router lacks SQM, enable QoS bandwidth limits capped at 90–95% of your measured download and upload speed.",
    },
    {
        q: "Does Wi-Fi increase bufferbloat compared to wired Ethernet?",
        a: "Yes. Half-duplex wireless airtime contention and Wi-Fi retries add extra latency jitter before packets even reach your router WAN queue. Testing once on Wi-Fi and once on wired Ethernet helps separate wireless interference from router bufferbloat.",
    },
];
