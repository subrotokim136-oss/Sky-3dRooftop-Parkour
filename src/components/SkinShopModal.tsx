import React from 'react';
import { SKINS_DATA } from '../game/skinsData';
import { GoldCoinIcon, ShirtIcon } from './Icons';

interface SkinShopModalProps {
  walletCoins: number;
  ownedSkins: string[];
  equippedSkin: string;
  onBuySkin: (skinId: string, price: number) => void;
  onEquipSkin: (skinId: string) => void;
  onClose: () => void;
}

export const SkinShopModal: React.FC<SkinShopModalProps> = ({
  walletCoins,
  ownedSkins,
  equippedSkin,
  onBuySkin,
  onEquipSkin,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skin-shop-title"
      data-testid="skin-shop-modal"
      className="fixed inset-0 z-40 bg-[rgba(15,23,42,0.68)] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-xl max-h-[90vh] bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl flex flex-col overflow-hidden text-[#0f172a]">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShirtIcon className="w-7 h-7 shrink-0" />
            <div>
              <h2
                id="skin-shop-title"
                className="font-display text-lg sm:text-xl font-bold tracking-wide leading-tight"
              >
                SKIN SHOP
              </h2>
              <p className="text-[11px] font-bold text-[#cbd5e1]">
                Unlock runner outfits with your Coin Wallet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-[#1e293b] border-2 border-[#334155] rounded-xl px-2.5 py-1">
              <GoldCoinIcon className="w-4 h-4 shrink-0" />
              <span className="font-num text-sm font-extrabold text-[#fde047]">
                {walletCoins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="arcade-btn cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1.5 font-display text-sm font-bold"
            >
              CLOSE
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SKINS_DATA.map((skin) => {
            const owned = ownedSkins.includes(skin.id);
            const equipped = equippedSkin === skin.id;
            const canAfford = walletCoins >= skin.price;

            return (
              <div
                key={skin.id}
                data-testid={`skin-card-${skin.id}`}
                className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-3 ${
                  equipped
                    ? 'bg-[#fef9c3] border-[#0f172a] shadow-[0_3px_0_#0f172a]'
                    : 'bg-white border-[#0f172a] shadow-[0_2px_0_#0f172a]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Stylized Outfit Swatch Avatar */}
                  <div
                    className="w-12 h-12 rounded-2xl border-2 border-[#0f172a] flex flex-col overflow-hidden shrink-0"
                    aria-hidden="true"
                  >
                    <div className="h-1/2 w-full" style={{ backgroundColor: skin.previewPrimary }} />
                    <div className="h-1/2 w-full flex">
                      <div className="w-1/2 h-full" style={{ backgroundColor: skin.previewSecondary }} />
                      <div className="w-1/2 h-full" style={{ backgroundColor: skin.previewAccent }} />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="font-display text-base font-bold leading-tight truncate">
                      {skin.name}
                    </div>
                    <div className="text-[11px] font-bold text-[#475569] leading-snug">
                      {skin.tagline}
                    </div>
                  </div>
                </div>

                {equipped ? (
                  <div className="w-full py-1.5 rounded-xl bg-[#0f172a] text-[#fde047] font-display text-xs font-bold text-center tracking-wider">
                    EQUIPPED
                  </div>
                ) : owned ? (
                  <button
                    type="button"
                    onClick={() => onEquipSkin(skin.id)}
                    className="arcade-btn cursor-pointer w-full py-1.5 rounded-xl bg-[#14b8a6] hover:bg-[#2dd4bf] text-white border-2 border-[#0f172a] font-display text-xs font-bold tracking-wide"
                  >
                    EQUIP
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuySkin(skin.id, skin.price)}
                    className={`arcade-btn w-full py-1.5 rounded-xl border-2 border-[#0f172a] font-display text-xs font-bold tracking-wide flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a]'
                        : 'cursor-not-allowed bg-[#cbd5e1] text-[#64748b] opacity-80'
                    }`}
                  >
                    <GoldCoinIcon className="w-4 h-4 shrink-0" />
                    <span>BUY · {skin.price}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
