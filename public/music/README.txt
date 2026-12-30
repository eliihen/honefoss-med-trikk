Music from OpenMSX, the free base music set for OpenTTD
https://github.com/OpenTTD/OpenMSX

Copyright (C) 2010-2021 OpenMSX Authors. Licensed under the GNU General Public
License version 2; see LICENSE.txt. The music is distributed in the hope that it
will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.

Changes: in December 2026 the MIDI files were rendered to MP3 with FluidSynth and
the FluidR3 GM soundfont, and adjusted to the same loudness. The MP3 files are
under the same licence. The MIDI files are unchanged.
The script that renders them is pipeline/music.sh in
https://github.com/eliihen/honefoss-med-trikk

Tracks (NAME.mp3, with its source in src/NAME.mid)

  src/tttheme2.mid
      OpenTTD journey, by -lucas-
  src/keep_on_rolling.mid
      Keep on Rolling, by Trolley Trev
  src/ttsong_iv_imuh3.mid
      Downtown cab ride, by imuh3
  src/modern_motion.mid
      Modern Motion, by Kyle Timmerman (Mr.Ksoft)
  src/busy_schedule.mid
      Busy Schedule, by mimm
  src/the_fast_route.mid
      The Fast Route, by mimm
  src/train_filled_with_cash.mid
      Train filled with cash, by imuh3
  src/the_hobo_redfarn.mid
      The Hobo, by Jim Redfarn
  src/city_blues_redfarn.mid
      City Blues, by Jim Redfarn
  src/midnight_snow_run.mid
      Midnight snow run, by Tistou Blomberg
  src/wood_whistles.mid
      Wood whistles, by Tistou Blomberg

Jim Redfarn's permission: src/redfarn_music_grant.txt

--------------------------------------------------------------------------------
FluidR3 GM soundfont, used to render the MP3 files

    Copyright © 2000-2002, 2008 Frank Wen
    Copyright © 2008 Toby Smithe

 Permission is hereby granted, free of charge, to any person
 obtaining a copy of this software and associated documentation
 files (the "Software"), to deal in the Software without
 restriction, including without limitation the rights to use,
 copy, modify, merge, publish, distribute, sublicense, and/or sell
 copies of the Software, and to permit persons to whom the
 Software is furnished to do so, subject to the following
 conditions:

 The above copyright notice and this permission notice shall be
 included in all copies or substantial portions of the Software.

 THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
 WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
 OTHER DEALINGS IN THE SOFTWARE.

The Debian packaging is Copyright © 2008 Toby Smithe <tsmithe@ubuntu.com> and
is licensed under the GPL; either version 2 of the License, or (at your
option) any later version, see `/usr/share/common-licenses/GPL-2'.
