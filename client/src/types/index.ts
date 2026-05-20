export type User = {
    id : string,
    username : string
}

export type AuthState = {
    user : User | null,
    token : string | null,
    isAuthenticated : boolean
}

export type ChatMessage = {
    id : string,
    text : string,
    sender : string,
    createdAt : string
}

export type NotificationItem  = {
    id : string;
    message : string;
}

