'use client';
import TeachApp from '@/components/teach/TeachApp';
import { allScenes } from '@/components/teach/scenes';

export default function TeachRoute() { return <TeachApp scenes={allScenes} />; }
