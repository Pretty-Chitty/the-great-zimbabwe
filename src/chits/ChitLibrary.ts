import { IChitLibrary } from "@pretty-chitty/core";

import { ActionCard } from "./ActionCard";
import { Cattle } from "./Cattle";
import { CattleSpark } from "./CattleSpark";
import { CattleStock } from "./CattleStock";
import { Court } from "./Court";
import { CraftsmanTile } from "./CraftsmanTile";
import { Cube } from "./Cube";
import { Disc } from "./Disc";
import { DiscSpark } from "./DiscSpark";
import { Display } from "./Display";
import { GodBox } from "./GodBox";
import { GodCard } from "./GodCard";
import { MainBoard } from "./MainBoard";
import { MapDropTarget } from "./MapDropTarget";
import { MapStage } from "./MapStage";
import { MapTile } from "./MapTile";
import { Plaque } from "./Plaque";
import { Player } from "./Player";
import { PlayerAid } from "./PlayerAid";
import { PriceMarker } from "./PriceMarker";
import { PricePile } from "./PricePile";
import { ResourcePile } from "./ResourcePile";
import { ResourceTile } from "./ResourceTile";
import { Root } from "./Root";
import { Shield } from "./Shield";
import { SpecialistCard } from "./SpecialistCard";
import { Square } from "./Square";
import { Supply } from "./Supply";
import { TechCard } from "./TechCard";
import { TechStack } from "./TechStack";
import { Terrain } from "./Terrain";
import { UsedMarker } from "./UsedMarker";
import { UsedSupply } from "./UsedSupply";
import { VpBoard } from "./VpBoard";
import { VpSpark } from "./VpSpark";
import { VrMarker } from "./VrMarker";
import { VrSpark } from "./VrSpark";
import { WaterPile } from "./WaterPile";
import { WaterTile } from "./WaterTile";

export const ChitLibrary: IChitLibrary<Player, Root> = {
  ActionCard,
  Cattle,
  CattleSpark,
  CattleStock,
  Court,
  CraftsmanTile,
  Cube,
  Disc,
  DiscSpark,
  Display,
  GodBox,
  GodCard,
  MainBoard,
  MapDropTarget,
  MapStage,
  MapTile,
  Plaque,
  Player,
  PlayerAid,
  PriceMarker,
  PricePile,
  ResourcePile,
  ResourceTile,
  Root,
  Shield,
  SpecialistCard,
  Square,
  Supply,
  TechCard,
  TechStack,
  Terrain,
  UsedMarker,
  UsedSupply,
  VpBoard,
  VpSpark,
  VrMarker,
  VrSpark,
  WaterPile,
  WaterTile,
};
