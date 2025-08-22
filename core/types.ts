export type DragEdge = 'left' | 'right' | 'body';


export type DurSeg = {
id: string | number;
durationMin: number; // minutes
color?: string;
label?: string;
};


export type WeightSeg = {
id: string | number;
weight: number; // layout basis (in units)
color?: string;
label?: string;
slack?: boolean; // true => empty space segment
disabled?: boolean;
};


export type TimeSeg = {
id: string | number;
start: Date;
end: Date;
color?: string;
label?: string;
};