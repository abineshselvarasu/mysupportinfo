import type { DiagnosticFaqItem } from "@/components/ui/DiagnosticFaqSection";

export const SPEEDTEST_FAQS: DiagnosticFaqItem[] = [
    {
        q: "What do download, upload, ping and jitter mean?",
        a: "Download speed is how fast data reaches you, which matters for streaming and downloads. Upload speed is how fast you send data, which matters for video calls, cloud backups and sending files. Ping is how long a tiny message takes to go to the test server and back. Jitter is how much that time changes from one message to the next: low jitter keeps calls and games smooth.",
    },
    {
        q: "What is latency under load?",
        a: "It is your ping while the connection is busy downloading or uploading. On a well-managed connection it stays close to your normal ping. If it rises a lot, your router is holding too much data in a queue, which is called bufferbloat and causes lag in games and freezes in calls while someone else downloads. The Bufferbloat Test grades this from A+ to F.",
    },
    {
        q: "Why is my result lower than my plan speed?",
        a: "Wi-Fi is the most common reason: test again on a cable or close to the router. Other devices and apps using the connection, a VPN, an old router and browser extensions can also lower the result. This test runs in your browser against our own servers, so on very fast plans of several hundred Mbps or more it may read lower than the full speed.",
    },
    {
        q: "How much data does one speed test use?",
        a: "Up to about 120 MB on a fast connection: up to about 60 MB downloaded and 20 MB uploaded, plus a little extra while the test stops. On slower connections it uses less, because the test runs for a fixed time. Keep this in mind on a mobile data plan.",
    },
    {
        q: "Is my result stored or shared?",
        a: "No. The test runs in your browser and your results are kept only on this device, in the history list below the test. Clear history removes them.",
    },
];

export const SPEEDTEST_HOWTO_STEPS = [
    { position: 1, name: "Pause other downloads", text: "Stop streaming, game updates and cloud backups on all devices so the test measures your full connection." },
    { position: 2, name: "Use a cable if you can", text: "Connect with an Ethernet cable, or sit near your Wi-Fi router, to remove Wi-Fi slowdowns from the result." },
    { position: 3, name: "Start the speed test", text: "Press Start Speed Test. The test measures ping and jitter, then download speed, then upload speed, in about 20 seconds." },
    { position: 4, name: "Compare with your plan", text: "Compare download and upload with your internet plan, and check latency under load to see whether your router causes lag." },
];
