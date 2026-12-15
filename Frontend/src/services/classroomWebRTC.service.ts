import type {
    ClassroomParticipant,
    ClassroomSocket,
    WebRTCIceCandidate,
    WebRTCSignalEvent,
    WebRTCSignalPayload,
} from "../types/classroomSocket";

const SIGNAL_TIMEOUT_MS = 10_000;

const MAX_PENDING_CANDIDATES = 256;

const MAX_PENDING_SIGNALS = 512;

const MEDIA_STATE_CHANNEL_LABEL =
    "classroom-media-state";

// ============================================
// PEER CONNECTION CONFIGURATION
// ============================================

const RTC_CONFIGURATION: RTCConfiguration = {
    iceServers: [
        {
            urls: "stun:stun.l.google.com:19302",
        },
    ],
};

// ============================================
// REMOTE PEER STATE
// ============================================

export interface ClassroomRemotePeer {
    participant: ClassroomParticipant;

    stream: MediaStream | null;

    connectionState: RTCPeerConnectionState;

    isRemoteCameraEnabled: boolean;

    errorMessage: string | null;
}

interface ClassroomPeer {
    participant: ClassroomParticipant;

    connection: RTCPeerConnection;

    remoteStream: MediaStream | null;

    pendingCandidates: WebRTCIceCandidate[];

    operations: Promise<void>;

    mediaStateChannel: RTCDataChannel | null;

    isRemoteCameraEnabled: boolean;

    errorMessage: string | null;
}

// ============================================
// WEBRTC SERVICE
// ============================================

export class ClassroomWebRTCService {
    private readonly socket: ClassroomSocket;

    private readonly liveSessionId: string;

    private readonly currentParticipant: ClassroomParticipant;

    private readonly onPeersChanged: (
        peers: ClassroomRemotePeer[],
    ) => void;

    private readonly onError: (
        message: string,
    ) => void;

    private readonly peers =
        new Map<string, ClassroomPeer>();

    private readonly participants =
        new Map<string, ClassroomParticipant>();

    private readonly pendingSignals: WebRTCSignalEvent[] =
        [];

    private localStream: MediaStream | null = null;

    private disposed = false;

    // ============================================
    // CONSTRUCTOR
    // ============================================

    constructor(
        socket: ClassroomSocket,

        liveSessionId: string,

        currentParticipant: ClassroomParticipant,

        onPeersChanged: (
            peers: ClassroomRemotePeer[],
        ) => void,

        onError: (
            message: string,
        ) => void,
    ) {
        this.socket = socket;

        this.liveSessionId = liveSessionId;

        this.currentParticipant =
            currentParticipant;

        this.onPeersChanged = onPeersChanged;

        this.onError = onError;
    }

    // ============================================
    // SYNCHRONIZE CLASSROOM PARTICIPANTS
    // ============================================

    syncParticipants(
        participants: ClassroomParticipant[],
    ): void {
        if (this.disposed) {
            return;
        }

        this.participants.clear();

        for (const participant of participants) {
            if (
                participant.socketId ===
                this.currentParticipant.socketId ||

                participant.classroomRole ===
                this.currentParticipant.classroomRole
            ) {
                continue;
            }

            this.participants.set(
                participant.socketId,

                participant,
            );
        }

        // ============================================
        // REMOVE PARTICIPANTS WHO LEFT
        // ============================================

        for (const socketId of this.peers.keys()) {
            if (!this.participants.has(socketId)) {
                this.removePeer(socketId);
            }
        }

        // ============================================
        // HOST INITIATES PEER CONNECTIONS
        // ============================================

        if (
            this.currentParticipant.classroomRole ===
            "host"
        ) {
            for (
                const participant of this.participants.values()
            ) {
                if (
                    this.peers.has(participant.socketId)
                ) {
                    continue;
                }

                const peer =
                    this.createPeer(participant);

                if (peer) {
                    this.enqueueOperation(
                        peer,

                        () => this.createOffer(peer),
                    );
                }
            }
        }

        // ============================================
        // PROCESS BUFFERED SIGNALS
        // ============================================

        const bufferedSignals =
            this.pendingSignals.splice(0);

        for (const event of bufferedSignals) {
            this.receiveSignal(event);
        }

        this.publishPeers();
    }

    // ============================================
    // CREATE PEER CONNECTION
    // ============================================

    private createPeer(
        participant: ClassroomParticipant,
    ): ClassroomPeer | null {
        const existing = this.peers.get(
            participant.socketId,
        );

        if (existing) {
            return existing;
        }

        try {
            const connection =
                new RTCPeerConnection(
                    RTC_CONFIGURATION,
                );

            const peer: ClassroomPeer = {
                participant,

                connection,

                remoteStream: null,

                pendingCandidates: [],

                operations: Promise.resolve(),

                mediaStateChannel: null,

                isRemoteCameraEnabled: false,

                errorMessage: null,
            };

            this.peers.set(
                participant.socketId,

                peer,
            );

            // ============================================
            // RECEIVE MEDIA STATE DATA CHANNEL
            // ============================================

            connection.ondatachannel = (event) => {
                if (
                    !this.isPeerActive(peer) ||

                    this.currentParticipant.classroomRole !==
                    "participant" ||

                    event.channel.label !==
                    MEDIA_STATE_CHANNEL_LABEL ||

                    peer.mediaStateChannel
                ) {
                    event.channel.close();

                    return;
                }

                this.bindMediaStateChannel(
                    peer,

                    event.channel,
                );
            };

            // ============================================
            // SEND LOCAL ICE CANDIDATE
            // ============================================

            connection.onicecandidate = (event) => {
                if (
                    !event.candidate ||

                    !this.isPeerActive(peer)
                ) {
                    return;
                }

                const candidate =
                    event.candidate.toJSON();

                if (!candidate.candidate) {
                    return;
                }

                void this.sendSignal(peer, {
                    type: "ice-candidate",

                    candidate: {
                        candidate: candidate.candidate,

                        sdpMid:
                            candidate.sdpMid ?? null,

                        sdpMLineIndex:
                            candidate.sdpMLineIndex ?? null,

                        usernameFragment:
                            candidate.usernameFragment ?? null,
                    },
                }).catch((error: unknown) => {
                    this.reportPeerError(
                        peer,

                        error,
                    );
                });
            };

            // ============================================
            // RECEIVE REMOTE MEDIA TRACK
            // ============================================

            connection.ontrack = (event) => {
                if (!this.isPeerActive(peer)) {
                    return;
                }

                const tracks =
                    peer.remoteStream?.getTracks() ?? [];

                const updatedTracks =
                    tracks.filter(
                        (track) =>
                            track.id !== event.track.id,
                    );

                peer.remoteStream = new MediaStream([
                    ...updatedTracks,

                    event.track,
                ]);

                this.publishPeers();
            };

            // ============================================
            // CONNECTION STATE CHANGE
            // ============================================

            connection.onconnectionstatechange = () => {
                if (!this.isPeerActive(peer)) {
                    return;
                }

                if (
                    connection.connectionState ===
                    "failed"
                ) {
                    peer.errorMessage =
                        "Media connection failed. Please rejoin the classroom.";
                }

                this.publishPeers();
            };

            this.publishPeers();

            return peer;
        } catch (error: unknown) {
            this.onError(
                error instanceof Error
                    ? error.message
                    : "Unable to create a media connection.",
            );

            return null;
        }
    }

    // ============================================
    // CREATE SDP OFFER
    // ============================================

    private async createOffer(
        peer: ClassroomPeer,
    ): Promise<void> {
        if (
            !this.isPeerActive(peer) ||

            this.currentParticipant.classroomRole !==
            "host"
        ) {
            return;
        }

        const connection =
            peer.connection;

        // ============================================
        // CREATE MEDIA STATE DATA CHANNEL
        // ============================================

        const mediaStateChannel =
            connection.createDataChannel(
                MEDIA_STATE_CHANNEL_LABEL,

                {
                    ordered: true,
                },
            );

        this.bindMediaStateChannel(
            peer,

            mediaStateChannel,
        );

        // ============================================
        // RESERVE AUDIO AND VIDEO TRANSCEIVERS
        // ============================================

        connection.addTransceiver("audio", {
            direction: "sendrecv",
        });

        connection.addTransceiver("video", {
            direction: "sendrecv",
        });

        await this.replaceLocalTracks(peer);

        // ============================================
        // GENERATE LOCAL SDP OFFER
        // ============================================

        const offer =
            await connection.createOffer();

        await connection.setLocalDescription(
            offer,
        );

        const sdp =
            connection.localDescription?.sdp;

        if (!sdp) {
            throw new Error(
                "Unable to generate WebRTC offer.",
            );
        }

        await this.sendSignal(peer, {
            type: "offer",

            sdp,
        });
    }

    // ============================================
    // BIND MEDIA STATE DATA CHANNEL
    // ============================================

    private bindMediaStateChannel(
        peer: ClassroomPeer,

        channel: RTCDataChannel,
    ): void {
        peer.mediaStateChannel = channel;

        // ============================================
        // SYNCHRONIZE INITIAL CAMERA STATE
        // ============================================

        channel.onopen = () => {
            this.sendCameraState(peer);
        };

        // ============================================
        // RECEIVE REMOTE CAMERA STATE
        // ============================================

        channel.onmessage = (event) => {
            if (!this.isPeerActive(peer)) {
                return;
            }

            if (
                typeof event.data !== "string" ||

                event.data.length > 256
            ) {
                return;
            }

            try {
                const payload: unknown =
                    JSON.parse(event.data);

                if (
                    typeof payload !== "object" ||

                    payload === null ||

                    !("type" in payload) ||

                    payload.type !== "camera-state" ||

                    !("enabled" in payload) ||

                    typeof payload.enabled !== "boolean"
                ) {
                    return;
                }

                peer.isRemoteCameraEnabled =
                    payload.enabled;

                this.publishPeers();
            } catch {
                // Ignore malformed media state messages.
            }
        };

        // ============================================
        // HANDLE DATA CHANNEL CLOSURE
        // ============================================

        channel.onclose = () => {
            if (!this.isPeerActive(peer)) {
                return;
            }

            peer.isRemoteCameraEnabled = false;

            this.publishPeers();
        };

        // Handle channels that are already open.

        if (channel.readyState === "open") {
            this.sendCameraState(peer);
        }
    }

    // ============================================
    // SEND CURRENT CAMERA STATE
    // ============================================

    private sendCameraState(
        peer: ClassroomPeer,
    ): void {
        if (!this.isPeerActive(peer)) {
            return;
        }

        const channel =
            peer.mediaStateChannel;

        if (
            !channel ||

            channel.readyState !== "open"
        ) {
            return;
        }

        const isCameraEnabled =
            peer.connection
                .getSenders()
                .some(
                    (sender) =>
                        sender.track?.kind === "video" &&

                        sender.track.readyState === "live" &&

                        sender.track.enabled,
                );

        try {
            channel.send(
                JSON.stringify({
                    type: "camera-state",

                    enabled: isCameraEnabled,
                }),
            );
        } catch (error: unknown) {
            this.reportPeerError(
                peer,

                error,
            );
        }
    }

    // ============================================
    // RECEIVE WEBRTC SIGNAL
    // ============================================

    receiveSignal(
        event: WebRTCSignalEvent,
    ): void {
        if (
            this.disposed ||

            event.liveSessionId !==
            this.liveSessionId ||

            event.senderSocketId ===
            this.currentParticipant.socketId
        ) {
            return;
        }

        const participant =
            this.participants.get(
                event.senderSocketId,
            );

        // ============================================
        // BUFFER SIGNAL UNTIL PARTICIPANT IS AVAILABLE
        // ============================================

        if (!participant) {
            if (
                this.pendingSignals.length <
                MAX_PENDING_SIGNALS
            ) {
                this.pendingSignals.push(event);
            } else {
                this.onError(
                    "Too many pending media signals. Please reconnect.",
                );
            }

            return;
        }

        const peer =
            this.createPeer(participant);

        if (!peer) {
            return;
        }

        this.enqueueOperation(
            peer,

            () =>
                this.handleSignal(
                    peer,

                    event.signal,
                ),
        );
    }

    // ============================================
    // PROCESS WEBRTC SIGNAL
    // ============================================

    private async handleSignal(
        peer: ClassroomPeer,

        signal: WebRTCSignalPayload,
    ): Promise<void> {
        const connection =
            peer.connection;

        switch (signal.type) {
            // ============================================
            // PROCESS SDP OFFER
            // ============================================

            case "offer": {
                if (
                    this.currentParticipant.classroomRole !==
                    "participant" ||

                    connection.signalingState !==
                    "stable"
                ) {
                    return;
                }

                await connection.setRemoteDescription({
                    type: "offer",

                    sdp: signal.sdp,
                });

                // Configure participant media channels.

                for (
                    const transceiver of connection.getTransceivers()
                ) {
                    transceiver.direction = "sendrecv";
                }

                await this.replaceLocalTracks(peer);

                await this.flushPendingCandidates(
                    peer,
                );

                // ============================================
                // GENERATE SDP ANSWER
                // ============================================

                const answer =
                    await connection.createAnswer();

                await connection.setLocalDescription(
                    answer,
                );

                const sdp =
                    connection.localDescription?.sdp;

                if (!sdp) {
                    throw new Error(
                        "Unable to generate WebRTC answer.",
                    );
                }

                await this.sendSignal(peer, {
                    type: "answer",

                    sdp,
                });

                return;
            }

            // ============================================
            // PROCESS SDP ANSWER
            // ============================================

            case "answer": {
                if (
                    this.currentParticipant.classroomRole !==
                    "host" ||

                    connection.signalingState !==
                    "have-local-offer"
                ) {
                    return;
                }

                await connection.setRemoteDescription({
                    type: "answer",

                    sdp: signal.sdp,
                });

                await this.flushPendingCandidates(
                    peer,
                );

                return;
            }

            // ============================================
            // PROCESS REMOTE ICE CANDIDATE
            // ============================================

            case "ice-candidate": {
                if (!connection.remoteDescription) {
                    if (
                        peer.pendingCandidates.length >=
                        MAX_PENDING_CANDIDATES
                    ) {
                        throw new Error(
                            "Too many pending ICE candidates.",
                        );
                    }

                    peer.pendingCandidates.push(
                        signal.candidate,
                    );

                    return;
                }

                await connection.addIceCandidate(
                    signal.candidate,
                );

                return;
            }
        }
    }

    // ============================================
    // PROCESS QUEUED ICE CANDIDATES
    // ============================================

    private async flushPendingCandidates(
        peer: ClassroomPeer,
    ): Promise<void> {
        const candidates =
            peer.pendingCandidates.splice(0);

        for (const candidate of candidates) {
            if (!this.isPeerActive(peer)) {
                return;
            }

            await peer.connection.addIceCandidate(
                candidate,
            );
        }
    }

    // ============================================
    // UPDATE LOCAL MEDIA STREAM
    // ============================================

    setLocalStream(
        stream: MediaStream | null,
    ): void {
        if (this.disposed) {
            return;
        }

        this.localStream = stream;

        for (const peer of this.peers.values()) {
            this.enqueueOperation(
                peer,

                () => this.replaceLocalTracks(peer),
            );
        }
    }

    // ============================================
    // REPLACE LOCAL MEDIA TRACKS
    // ============================================

    private async replaceLocalTracks(
        peer: ClassroomPeer,
    ): Promise<void> {
        const transceivers =
            peer.connection.getTransceivers();

        for (const transceiver of transceivers) {
            if (!this.isPeerActive(peer)) {
                return;
            }

            const kind =
                transceiver.receiver.track.kind;

            const nextTrack =
                this.localStream
                    ?.getTracks()
                    .find(
                        (track) =>
                            track.kind === kind &&

                            track.readyState === "live",
                    ) ?? null;

            if (
                transceiver.sender.track !== nextTrack
            ) {
                await transceiver.sender.replaceTrack(
                    nextTrack,
                );
            }
        }

        // ============================================
        // SYNCHRONIZE CAMERA STATE AFTER TRACK UPDATE
        // ============================================

        this.sendCameraState(peer);
    }

    // ============================================
    // SEND SIGNAL THROUGH SOCKET.IO
    // ============================================

    private async sendSignal(
        peer: ClassroomPeer,

        signal: WebRTCSignalPayload,
    ): Promise<void> {
        if (!this.isPeerActive(peer)) {
            return;
        }

        if (!this.socket.connected) {
            throw new Error(
                "Classroom signaling connection is unavailable.",
            );
        }

        const result = await this.socket
            .timeout(SIGNAL_TIMEOUT_MS)
            .emitWithAck(
                "webrtc:signal",

                {
                    liveSessionId:
                        this.liveSessionId,

                    targetSocketId:
                        peer.participant.socketId,

                    signal,
                },
            );

        if (!result.success) {
            throw new Error(
                result.message,
            );
        }

        if (!result.data.relayed) {
            throw new Error(
                "Unable to relay WebRTC signal.",
            );
        }
    }

    // ============================================
    // SERIALIZE OPERATIONS FOR EACH PEER
    // ============================================

    private enqueueOperation(
        peer: ClassroomPeer,

        operation: () => Promise<void>,
    ): void {
        peer.operations = peer.operations
            .then(async () => {
                if (!this.isPeerActive(peer)) {
                    return;
                }

                await operation();
            })
            .catch((error: unknown) => {
                this.reportPeerError(
                    peer,

                    error,
                );
            });
    }

    // ============================================
    // PEER ERROR HANDLING
    // ============================================

    private reportPeerError(
        peer: ClassroomPeer,

        error: unknown,
    ): void {
        if (!this.isPeerActive(peer)) {
            return;
        }

        peer.errorMessage =
            error instanceof Error
                ? error.message
                : "Media connection operation failed.";

        this.publishPeers();
    }

    // ============================================
    // VALIDATE ACTIVE PEER
    // ============================================

    private isPeerActive(
        peer: ClassroomPeer,
    ): boolean {
        return (
            !this.disposed &&

            this.peers.get(
                peer.participant.socketId,
            ) === peer &&

            peer.connection.connectionState !==
            "closed"
        );
    }

    // ============================================
    // PUBLISH REMOTE PEER STATE
    // ============================================

    private publishPeers(): void {
        if (this.disposed) {
            return;
        }

        this.onPeersChanged(
            Array.from(
                this.peers.values(),

                (peer): ClassroomRemotePeer => ({
                    participant:
                        peer.participant,

                    stream:
                        peer.remoteStream,

                    connectionState:
                        peer.connection.connectionState,

                    isRemoteCameraEnabled:
                        peer.isRemoteCameraEnabled,

                    errorMessage:
                        peer.errorMessage,
                }),
            ),
        );
    }

    // ============================================
    // REMOVE PEER CONNECTION
    // ============================================

    private removePeer(
        socketId: string,
    ): void {
        const peer =
            this.peers.get(socketId);

        if (!peer) {
            return;
        }

        this.peers.delete(socketId);

        // ============================================
        // REMOVE PEER EVENT HANDLERS
        // ============================================

        peer.connection.onicecandidate = null;

        peer.connection.ontrack = null;

        peer.connection.onconnectionstatechange =
            null;

        peer.connection.ondatachannel = null;

        // ============================================
        // CLOSE MEDIA STATE DATA CHANNEL
        // ============================================

        const channel =
            peer.mediaStateChannel;

        if (channel) {
            channel.onopen = null;

            channel.onmessage = null;

            channel.onclose = null;

            channel.close();

            peer.mediaStateChannel = null;
        }

        // ============================================
        // RELEASE PEER RESOURCES
        // ============================================

        peer.pendingCandidates.length = 0;

        peer.connection.close();

        peer.remoteStream = null;

        peer.isRemoteCameraEnabled = false;
    }

    // ============================================
    // CLEANUP ALL PEER CONNECTIONS
    // ============================================

    dispose(): void {
        if (this.disposed) {
            return;
        }

        this.disposed = true;

        for (const socketId of this.peers.keys()) {
            this.removePeer(socketId);
        }

        this.participants.clear();

        this.pendingSignals.length = 0;

        this.localStream = null;
    }
}