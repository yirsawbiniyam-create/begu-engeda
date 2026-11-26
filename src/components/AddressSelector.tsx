import React, { useState, useEffect } from 'react';
import { MapPin, Building2, Map as MapIcon } from 'lucide-react';
import {
  REGION_NAME,
  REGION_DISPLAY,
  CITY_ADMINISTRATIONS,
  ZONES,
  LocationType,
  StructuredAddress,
  getCityConfig,
  getZoneConfig,
} from '../lib/locations';
import { cn } from '../lib/utils';

interface AddressSelectorProps {
  value: StructuredAddress;
  onChange: (addr: StructuredAddress) => void;
  theme?: 'dark' | 'light';
  /**
   * When true (e.g. Police oversight at City/Zone level), hides Wereda & Kebele
   * and clearly explains that oversight covers the entire selected City or Zone.
   */
  hideSubLevels?: boolean;
  /**
   * When true (e.g. Wereda-level police oversight), hides Kebele so oversight
   * covers all Kebeles under the selected Wereda.
   */
  hideKebele?: boolean;
  /**
   * Whether Wereda & Kebele are required when shown.
   * For Assosa City and Assosa/Metekel/Kamashi Zones, Wereda is required.
   * For Bambasi, Gilgel Beles, Kamashi City, and Mao-Komo Special Wereda, Wereda is optional.
   */
  requireWereda?: boolean;
  requireKebele?: boolean;
  /**
   * Optional callback when locationType changes
   */
  onLocationTypeChange?: (type: LocationType) => void;
}

export const AddressSelector: React.FC<AddressSelectorProps> = ({
  value,
  onChange,
  theme = 'light',
  hideSubLevels = false,
  hideKebele = false,
  requireWereda = false,
  requireKebele = false,
  onLocationTypeChange,
}) => {
  const isDark = theme === 'dark';

  const inferredLocationType: LocationType =
    value.locationType || (value.zone && !value.city ? 'zone' : 'city_admin');

  const selectedCityConfig =
    inferredLocationType === 'city_admin' ? getCityConfig(value.city) : undefined;
  const selectedZoneConfig =
    inferredLocationType === 'zone' ? getZoneConfig(value.zone) : undefined;

  const isAssosaCity = selectedCityConfig?.value === 'አሶሳ ከተማ';
  const isSpecialWereda = Boolean(selectedZoneConfig?.isSpecialWereda);

  const presetKebeles =
    inferredLocationType === 'city_admin'
      ? selectedCityConfig?.kebeles || []
      : selectedZoneConfig?.kebeles || [];
  const hasPresetKebeles = presetKebeles.length > 0;

  // Track whether user picked custom kebele mode for locations with preset Kebele 01..10 lists
  const [customKebeleMode, setCustomKebeleMode] = useState<boolean>(() => {
    if (!hasPresetKebeles || !value.kebele) return false;
    return !presetKebeles.includes(value.kebele);
  });

  useEffect(() => {
    if (!hasPresetKebeles) {
      setCustomKebeleMode(false);
    } else if (value.kebele && !presetKebeles.includes(value.kebele)) {
      setCustomKebeleMode(true);
    }
  }, [hasPresetKebeles, value.city, value.zone, value.kebele]);

  const labelClass = isDark
    ? 'text-xs font-bold text-slate-300 tracking-wide'
    : 'text-xs font-bold text-slate-600 tracking-wide';

  const inputClass = isDark
    ? 'w-full px-3.5 py-2.5 bg-slate-950/90 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 outline-none text-xs sm:text-sm'
    : 'w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-amber-500 focus:bg-white outline-none text-sm font-medium';

  const selectClass = cn(inputClass, 'cursor-pointer');

  const handleLocationTypeSwitch = (nextType: LocationType) => {
    setCustomKebeleMode(false);
    if (nextType === 'city_admin') {
      const defaultCity = CITY_ADMINISTRATIONS[0];
      onChange({
        region: REGION_NAME,
        locationType: 'city_admin',
        city: defaultCity.value,
        zone: '',
        wereda: '',
        kebele: '',
      });
    } else {
      const defaultZone = ZONES[0];
      onChange({
        region: REGION_NAME,
        locationType: 'zone',
        zone: defaultZone.value,
        city: '',
        wereda: '',
        kebele: '',
      });
    }
    onLocationTypeChange?.(nextType);
  };

  const handleCityChange = (nextCityValue: string) => {
    setCustomKebeleMode(false);
    onChange({
      region: REGION_NAME,
      locationType: 'city_admin',
      city: nextCityValue,
      zone: '',
      wereda: '',
      kebele: '',
    });
  };

  const handleZoneChange = (nextZoneValue: string) => {
    setCustomKebeleMode(false);
    onChange({
      region: REGION_NAME,
      locationType: 'zone',
      zone: nextZoneValue,
      city: '',
      wereda: '',
      kebele: '',
    });
  };

  const renderKebeleSelectorWithPresets = (mustSelectWeredaFirst: boolean) => {
    const isDisabled = mustSelectWeredaFirst && !value.wereda;
    return (
      <div className="space-y-2">
        <select
          required={requireKebele && !customKebeleMode}
          disabled={isDisabled}
          className={cn(selectClass, isDisabled && 'opacity-50 cursor-not-allowed')}
          value={customKebeleMode ? '__CUSTOM__' : value.kebele}
          onChange={(e) => {
            const selected = e.target.value;
            if (selected === '__CUSTOM__') {
              setCustomKebeleMode(true);
              onChange({ ...value, kebele: '' });
            } else {
              setCustomKebeleMode(false);
              onChange({ ...value, kebele: selected });
            }
          }}
        >
          <option value="">
            {isDisabled
              ? '-- መጀመሪያ ወረዳ ይምረጡ --'
              : '-- ቀበሌ ይምረጡ (01 - 10 ወይም ሌላ) --'}
          </option>
          {presetKebeles.map((k) => (
            <option key={k} value={k} className={isDark ? 'bg-slate-900 text-white' : ''}>
              {k}
            </option>
          ))}
          <option value="__CUSTOM__" className={isDark ? 'bg-slate-900 text-amber-300' : 'text-amber-700 font-bold'}>
            ሌላ / ራስዎ ይጻፉ (Write Custom Kebele)
          </option>
        </select>

        {customKebeleMode && (
          <input
            type="text"
            required={requireKebele}
            placeholder="የቀበሌውን ስም ወይም ቁጥር ይጻፉ..."
            className={inputClass}
            value={value.kebele}
            onChange={(e) => onChange({ ...value, kebele: e.target.value })}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Region (Fixed to Benishangul-Gumuz Region) */}
      <div className="space-y-1">
        <label className={labelClass}>ክልል / Region</label>
        <div
          className={cn(
            'flex items-center px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold',
            isDark
              ? 'bg-slate-950/60 border-slate-700/80 text-amber-300'
              : 'bg-amber-50/70 border-amber-200 text-amber-950'
          )}
        >
          <MapPin className="w-4 h-4 mr-2 shrink-0 text-amber-500" />
          <span>{REGION_DISPLAY}</span>
        </div>
      </div>

      {/* Level 1 under Region: City Administration vs Zone */}
      <div className="space-y-1.5">
        <label className={labelClass}>
          በክልሉ ስር የሚገኝ መዋቅር / Administrative Division *
        </label>
        <div
          className={cn(
            'grid grid-cols-2 gap-1.5 p-1 rounded-xl border',
            isDark
              ? 'bg-slate-950/90 border-slate-700'
              : 'bg-slate-100 border-slate-200'
          )}
        >
          <button
            type="button"
            onClick={() => handleLocationTypeSwitch('city_admin')}
            className={cn(
              'py-2 px-3 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5',
              inferredLocationType === 'city_admin'
                ? isDark
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'bg-white text-amber-800 font-extrabold shadow-sm'
                : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span>ከተማ አስተዳደር (City)</span>
          </button>
          <button
            type="button"
            onClick={() => handleLocationTypeSwitch('zone')}
            className={cn(
              'py-2 px-3 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5',
              inferredLocationType === 'zone'
                ? isDark
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'bg-white text-amber-800 font-extrabold shadow-sm'
                : isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span>ዞን (Zone)</span>
          </button>
        </div>
      </div>

      {/* Level 2: City Administration OR Zone Selection */}
      {inferredLocationType === 'city_admin' ? (
        <div className="space-y-1">
          <label className={labelClass}>ከተማ አስተዳደር ይምረጡ / Select City Administration *</label>
          <select
            required
            className={selectClass}
            value={value.city}
            onChange={(e) => handleCityChange(e.target.value)}
          >
            <option value="" disabled>
              -- ከተማ ይምረጡ / Select City --
            </option>
            {CITY_ADMINISTRATIONS.map((c) => (
              <option key={c.value} value={c.value} className={isDark ? 'bg-slate-900 text-white' : ''}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="space-y-1">
          <label className={labelClass}>ዞን ይምረጡ / Select Zone *</label>
          <select
            required
            className={selectClass}
            value={value.zone}
            onChange={(e) => handleZoneChange(e.target.value)}
          >
            <option value="" disabled>
              -- ዞን ይምረጡ / Select Zone --
            </option>
            {ZONES.map((z) => (
              <option key={z.value} value={z.value} className={isDark ? 'bg-slate-900 text-white' : ''}>
                {z.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Level 3 & 4: Wereda and Kebele (hidden when City/Zone level police oversight) */}
      {hideSubLevels ? (
        <div
          className={cn(
            'p-3 rounded-xl border text-xs font-medium',
            isDark
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          )}
        >
          {inferredLocationType === 'city_admin'
            ? 'የከተማ አስተዳደር ፖሊስ ስለሆነ በተመረጠው ከተማ ስር ካሉ ሁሉም አልጋ ቤቶች ሪፖርት ይደርሰዋል፤ ወረዳና ቀበሌ መሙላት አያስፈልግም።'
            : isSpecialWereda
              ? 'የልዩ ወረዳ ፖሊስ ስለሆነ በማዖና ኮሞ ልዩ ወረዳ ስር ካሉ ሁሉም አልጋ ቤቶች ሪፖርት ይደርሰዋል።'
              : 'የዞን ፖሊስ ስለሆነ በተመረጠው ዞን ስር ካሉ ሁሉም አልጋ ቤቶች ሪፖርት ይደርሰዋል፤ ወረዳና ቀበሌ መሙላት አያስፈልግም።'}
        </div>
      ) : inferredLocationType === 'city_admin' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Wereda under City Admin */}
          {selectedCityConfig?.hasWeredas ? (
            <div className="space-y-1">
              <label className={labelClass}>
                ወረዳ / Wereda {requireWereda ? '*' : ''}
              </label>
              <select
                required={requireWereda}
                className={selectClass}
                value={value.wereda}
                onChange={(e) =>
                  onChange({
                    ...value,
                    region: REGION_NAME,
                    locationType: 'city_admin',
                    wereda: e.target.value,
                    kebele: '',
                  })
                }
              >
                <option value="">-- ወረዳ ይምረጡ / Select Wereda --</option>
                {selectedCityConfig.weredas?.map((w) => (
                  <option key={w.value} value={w.value} className={isDark ? 'bg-slate-900 text-white' : ''}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-1">
              <label className={labelClass}>
                ወረዳ / Wereda (ካለ ይጻፉ / ከሌለ ይተዉት)
              </label>
              <input
                type="text"
                placeholder="ወረዳ ካለ ይጻፉ (Optional)"
                className={inputClass}
                value={value.wereda}
                onChange={(e) =>
                  onChange({
                    ...value,
                    region: REGION_NAME,
                    locationType: 'city_admin',
                    wereda: e.target.value,
                  })
                }
              />
            </div>
          )}

          {/* Kebele under City Admin */}
          {!hideKebele ? (
            <div className="space-y-1">
              <label className={labelClass}>
                ቀበሌ / Kebele {requireKebele ? '*' : ''}
              </label>
              {hasPresetKebeles ? (
                renderKebeleSelectorWithPresets(isAssosaCity)
              ) : (
                <input
                  type="text"
                  required={requireKebele}
                  placeholder="የቀበሌውን ስም/ቁጥር ይጻፉ (e.g. ቀበሌ 01)"
                  className={inputClass}
                  value={value.kebele}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      region: REGION_NAME,
                      locationType: 'city_admin',
                      kebele: e.target.value,
                    })
                  }
                />
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <label className={labelClass}>ቀበሌ / Kebele</label>
              <div
                className={cn(
                  'px-3.5 py-2.5 rounded-xl border text-xs font-semibold',
                  isDark
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                )}
              >
                በተመረጠው ወረዳ ውስጥ ያሉ ሁሉም ቀበሌዎች
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Zone -> Wereda + Kebele (Special Wereda gets optional Wereda + Kebele 01..10 + Custom) */
        <div className={cn('grid grid-cols-1 gap-3', !hideKebele && 'sm:grid-cols-2')}>
          <div className="space-y-1">
            <label className={labelClass}>
              {isSpecialWereda
                ? 'ንዑስ ወረዳ / Sub-Wereda (ካለ ይጻፉ / ከሌለ ይተዉት)'
                : `ወረዳ / Wereda ${requireWereda ? '*' : ''}`}
            </label>
            <input
              type="text"
              required={!isSpecialWereda && requireWereda}
              placeholder={
                isSpecialWereda
                  ? 'ልዩ ወረዳ (ተጨማሪ ካለ ይጻፉ - Optional)'
                  : 'ወረዳውን ይጻፉ (Write Wereda)'
              }
              className={inputClass}
              value={value.wereda}
              onChange={(e) =>
                onChange({
                  ...value,
                  region: REGION_NAME,
                  locationType: 'zone',
                  wereda: e.target.value,
                })
              }
            />
          </div>
          {!hideKebele && (
            <div className="space-y-1">
              <label className={labelClass}>
                ቀበሌ / Kebele {requireKebele ? '*' : ''}
              </label>
              {hasPresetKebeles ? (
                renderKebeleSelectorWithPresets(false)
              ) : (
                <input
                  type="text"
                  required={requireKebele}
                  placeholder="ቀበሌውን ይጻፉ (Write Kebele)"
                  className={inputClass}
                  value={value.kebele}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      region: REGION_NAME,
                      locationType: 'zone',
                      kebele: e.target.value,
                    })
                  }
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
