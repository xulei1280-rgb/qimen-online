//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));
;
(function () {
  'use strict';
  function mount() {
    if (document.getElementById('service-drawer')) return;
    var style = document.createElement('style');
    style.textContent = '.site-service{position:fixed;right:16px;bottom:20px;z-index:100;display:flex;flex-direction:column;align-items:flex-end;gap:8px;width:max-content;max-width:min(260px,calc(100vw - 24px));padding:0;border:none;background:transparent;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;font:13px/1.5 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;}.service-dialog button{cursor:pointer;padding:8px 12px}.service-dialog{box-sizing:border-box;margin:auto;width:min(440px,calc(100vw - 24px));max-height:85vh;overflow:auto;border:1px solid #888;border-radius:10px;padding:20px;background:Canvas;color:CanvasText;font:14px/1.7 system-ui,sans-serif}.service-dialog::backdrop{background:#0008}.service-dialog label{display:block;margin:10px 0}.service-dialog input,.service-dialog textarea,.service-dialog select{box-sizing:border-box;width:100%;font:inherit;padding:6px}.service-dialog textarea{min-height:130px}.service-dialog a{overflow-wrap:anywhere}.service-dialog [role=status]{min-height:1.7em}.service-actions{display:flex;gap:8px;justify-content:flex-end}#support-success-dialog,#support-dialog,#feedback-dialog{border:1px solid rgba(110,84,44,.26);border-radius:16px;padding:22px 22px 18px;background:#fffdf8;color:#2b261f;font:14px/1.7 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;box-shadow:0 1px 0 rgba(255,255,255,.75) inset,0 22px 48px -34px rgba(64,44,14,.38),0 2px 6px -3px rgba(64,44,14,.08)}#support-success-dialog::backdrop,#support-dialog::backdrop,#feedback-dialog::backdrop{background:rgba(27,24,20,.46)}#support-success-dialog h2,#feedback-dialog h2{margin:0 0 8px;font-family:"Noto Serif SC","Songti SC","STSong",serif;font-size:22px;font-weight:600;letter-spacing:.12em;color:#1b1814}#support-dialog>p{margin:0 0 12px;color:#7a6f62;font-size:13px;line-height:1.75}#feedback-dialog .feedback-lead{margin:0 0 14px;color:#7a6f62;font-size:13px;line-height:1.7}#feedback-dialog label{margin:12px 0;color:#2b261f;font-size:13px}#feedback-dialog .feedback-hint{display:block;margin:4px 0 6px;color:#a2978a;font-size:12px;line-height:1.6;font-weight:400}#feedback-dialog input,#feedback-dialog textarea,#feedback-dialog select{margin-top:6px;padding:10px 12px;border:1px solid rgba(110,84,44,.26);border-radius:12px;background:#fffcf7;color:#2b261f}#feedback-dialog textarea{min-height:140px;resize:vertical}#feedback-dialog input:focus-visible,#feedback-dialog textarea:focus-visible,#feedback-dialog select:focus-visible{outline:2px solid #b08a46;outline-offset:2px}#support-success-dialog .service-actions,#support-dialog .service-actions,#feedback-dialog .service-actions{margin-top:18px;gap:12px}#support-success-dialog .service-actions button,#support-dialog .service-actions button,#feedback-dialog .service-actions button{min-height:44px;padding:0 18px;border-radius:14px;font:500 14px/1 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.06em;transition:transform .25s cubic-bezier(.22,1,.36,1),box-shadow .25s cubic-bezier(.22,1,.36,1),background .25s cubic-bezier(.22,1,.36,1),border-color .25s cubic-bezier(.22,1,.36,1),color .25s cubic-bezier(.22,1,.36,1)}#support-success-close,#support-dialog #support-close,#feedback-dialog #feedback-close{border:1px solid rgba(110,84,44,.18);background:#fffcf7;color:#7a6f62;box-shadow:none;font-weight:500}#support-dialog #support-close:hover,#feedback-dialog #feedback-close:hover,#support-success-close:hover{border-color:rgba(176,138,70,.4);background:#fff7e8;color:#2b261f;transform:translateY(-1px)}#support-dialog #support-pay,#feedback-dialog #feedback-submit{border:1px solid rgba(220,192,138,.4);background:linear-gradient(180deg,#f5e6c4 0%,#e0c48e 55%,#d2b277 100%);color:#1b1814;font-weight:600;box-shadow:0 1px 0 rgba(255,255,255,.55) inset,0 8px 18px -14px rgba(110,84,44,.35)}#support-dialog #support-pay:hover:not(:disabled),#feedback-dialog #feedback-submit:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 12px 22px -14px rgba(110,84,44,.42)}#support-dialog #support-pay:disabled,#feedback-dialog #feedback-submit:disabled{opacity:.45;cursor:not-allowed;box-shadow:none;transform:none}#support-open{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px 0 14px;border:1px solid rgba(220,192,138,.5);border-radius:999px;background:linear-gradient(180deg,#f1dcab,#d2b277);color:#1b1814;font:600 13px/1 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 1px 0 rgba(255,255,255,.55) inset,0 10px 22px -14px rgba(110,84,44,.45);transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .2s cubic-bezier(.22,1,.36,1);}#support-open .support-open-icon{width:22px;height:22px;border-radius:50%;background:rgba(255,253,248,.55);display:grid;place-items:center;flex:0 0 auto;}#support-open .support-open-icon svg{width:14px;height:14px;display:block;}#support-open:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 14px 24px -14px rgba(110,84,44,.5);}#support-open:active{transform:translateY(0);}#feedback-open{min-height:auto;min-width:auto;width:auto;padding:4px 8px;border:none;border-radius:0;background:transparent;color:#8a6a2f;font:500 12px/1.4 "PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.08em;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(176,138,70,.45);box-shadow:none;cursor:pointer;transition:color .2s cubic-bezier(.22,1,.36,1),text-decoration-color .2s cubic-bezier(.22,1,.36,1);}#feedback-open:hover{color:#b08a46;text-decoration-color:rgba(176,138,70,.8);transform:none;background:transparent;border:none;box-shadow:none;}#feedback-open:active{transform:none;}#service-status{color:#7a6f62;font-size:12px;line-height:1.5;max-width:220px;text-align:right}@media (prefers-reduced-motion:reduce){#support-open,#feedback-open{transition:none}#support-open:hover,#support-open:active,#feedback-open:hover,#feedback-open:active{transform:none}#support-success-dialog .service-actions button,#support-dialog .service-actions button,#feedback-dialog .service-actions button{transition:none}#support-dialog #support-close:hover,#feedback-dialog #feedback-close:hover,#support-success-close:hover,#support-dialog #support-pay:hover:not(:disabled),#feedback-dialog #feedback-submit:hover:not(:disabled){transform:none}}';
    document.head.appendChild(style);
    style.textContent += '.service-dialog [hidden]{display:none}.support-qr{text-align:center}.support-qr svg{display:block;width:256px;max-width:100%;height:auto;margin:12px auto;background:#fff}';
    var root = document.createElement('div');
    root.innerHTML = '<div class="site-service" id="service-drawer"><button type="button" id="support-open"><span class="support-open-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4.5 9.5h12.5a1.5 1.5 0 0 1 1.5 1.5v1.2c0 2.9-2.1 5.3-5 5.8V20H9v-1.999a6.5 6.5 0 0 1-4.5-6.2V9.5Z" stroke="#1b1814" stroke-width="1.6" stroke-linejoin="round"/><path d="M18.5 10.5h1.2A2.3 2.3 0 0 1 22 12.8v0A2.3 2.3 0 0 1 19.7 15H18.2" stroke="#1b1814" stroke-width="1.6" stroke-linecap="round"/><path d="M9 4.5c.4 1 .4 1.8 0 2.6M12 4c.5 1.1.5 2 0 3M15 4.5c.4 1 .4 1.8 0 2.6" stroke="#8a6a2f" stroke-width="1.4" stroke-linecap="round"/></svg></span>请作者喝杯奶茶</button><button type="button" id="feedback-open">说说想法</button><span id="service-status" role="status"></span></div>' +
      '<dialog class="service-dialog" id="feedback-dialog" aria-labelledby="feedback-title"><form id="feedback-form"><div class="service-dialog-head"><h2 id="feedback-title" tabindex="-1">有想法跟我说</h2><button type="button" class="service-dialog-x" id="feedback-close-x" aria-label="关闭弹窗">×</button></div>' +
      '<p class="feedback-lead">排盘和 AI 都靠大家试用才知道哪里别扭，说一句就很有帮助。</p>' +
      '<label>想说什么<select name="type"><option value="功能建议">想加功能</option><option value="排盘有误">排盘好像不对</option><option value="AI 解读问题">AI 说得不对劲</option><option value="其他">其他</option></select></label>' +
      '<label>内容<textarea name="content" required maxlength="1000" placeholder="哪一步不顺手、希望加什么，随便写两句就行"></textarea></label>' +
      '<label>联系方式（选填）<span class="feedback-hint">如果采纳了你的意见，改好后我会尽量通知你。</span><input name="contact" maxlength="200" placeholder="邮箱或微信号，可不填"></label>' +
      '<p role="status" id="feedback-status"></p><div class="service-actions"><button type="button" id="feedback-close">关闭</button><button type="submit" id="feedback-submit">发给作者</button></div></form></dialog>' +
      '<dialog class="service-dialog" id="support-dialog" aria-labelledby="support-title"><div class="service-dialog-head"><h2 id="support-title" tabindex="-1" autofocus>请作者喝杯奶茶</h2><button type="button" class="service-dialog-x" id="support-close-x" aria-label="关闭弹窗">×</button></div>' +
      '<p>排盘可以一直免费用。AI 解读有模型费用，所以每天有少量免费次数；用完仍可看盘，只是暂时不能再问 AI。</p><p>愿意的话可自愿支持——支持后这台设备获得 AI 次数包，不设每日上限。打不打赏都不影响内容。</p>' +
      '<section id="support-quota-card" role="status" aria-live="polite"></section>' +
      '<p>次数跟随当前浏览器保存的凭证。换设备或清理浏览器前，可以先复制凭证码妥善保存。</p>' +
      '<details id="support-recovery"><summary>凭证码与跨设备恢复</summary>' +
      '<div class="support-code-row"><p id="support-code-preview"></p><button type="button" id="support-copy-code">复制凭证码</button></div>' +
      '<label for="support-restore-code">在另一台设备恢复</label><div class="support-code-row"><input id="support-restore-code" type="password" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<button type="button" id="support-restore">验证并恢复</button></div><p id="support-restore-status" role="status"></p></details>' +
      '<p id="support-default"><span class="support-amount-label">支持金额</span><strong id="support-amount-display">6</strong> <span class="support-amount-unit">元</span></p><button type="button" id="support-custom">自定义</button><label id="support-custom-field" hidden>支持金额（元）<input id="support-amount" type="number" min="6" max="999999999" step="1" value="6" inputmode="numeric" placeholder="最低 6 元"></label><p>随缘量力，多一点支持，能有更多的 AI 次数。</p>' +
      '<div class="support-qr" id="support-qr" hidden role="img" aria-label="付款二维码"></div><p id="support-scan" hidden>用手机微信或支付宝扫码即可；付款后本页会自动确认。</p>' +
      '<p id="support-link"></p><p role="status" id="support-status"></p><div class="service-actions"><button type="button" id="support-close">关闭</button><button type="button" id="support-pay">打开付款页</button></div></dialog>' +
      '<dialog class="service-dialog" id="support-success-dialog" aria-labelledby="support-success-title"><div class="service-dialog-head"><h2 id="support-success-title" tabindex="-1">感谢支持，心意已收到。</h2><button type="button" class="service-dialog-x" id="support-success-close-x" aria-label="关闭弹窗">×</button></div><p id="support-success-detail"></p><p>请妥善保存凭证码。持有此码的设备可共用次数与有效期。</p><p id="support-success-copy-status" role="status"></p><div class="service-actions"><button type="button" id="support-success-copy">复制专属凭证码</button><button type="button" id="support-success-close">关闭</button></div></dialog>';
    style.textContent += '#support-title:focus{outline:none}#support-dialog #support-default{text-align:center;margin:20px 0 12px;color:#8a6a2f;line-height:1.25;overflow-wrap:anywhere}#support-default .support-amount-label{display:block;font-size:13px;color:#7a6f62;margin-bottom:8px}#support-amount-display{font:600 40px/1.25 "Noto Serif SC","Songti SC",serif}#support-default .support-amount-unit{font-size:20px}#support-dialog #support-custom{display:block;margin:0 auto 14px;min-height:44px;padding:8px 20px;border:1px solid rgba(110,84,44,.4);border-radius:10px;background:#fff7e8;color:#8a6a2f;font:inherit;font-weight:600}#support-amount{font-size:16px}#support-amount::placeholder{color:#a2978a}.service-dialog [hidden]{display:none}.site-service.service-mobile{touch-action:pan-y;transition:transform .25s ease}.site-service.service-mobile.service-collapsed{transform:translateX(calc(100% + 16px - var(--service-reveal,0px)));transition:none;clip-path:inset(0)}.service-mobile.service-collapsed #support-open{align-self:flex-start;transform:none}.service-mobile.service-collapsed #feedback-open,.service-mobile.service-collapsed #service-status{visibility:hidden}.site-service.service-mobile.service-hidden{visibility:hidden;pointer-events:none}@media(prefers-reduced-motion:reduce){.site-service.service-mobile{transition:none}}';
    style.textContent += '.site-service.service-mobile{bottom:var(--service-bottom,88px)}.site-service.service-obstructed{visibility:hidden;pointer-events:none}';
    style.textContent += `
      #support-dialog > p { margin: 0 0 8px; }
      #support-dialog #support-default { margin: 8px 0 6px; }
      #support-dialog #support-custom { margin-bottom: 6px; }
      #support-dialog .service-actions { margin-top: 8px; }
      #support-dialog [role="status"]:empty, #support-link:empty { margin: 0; min-height: 0; }
      #support-quota-card {
        background: #fff7e8; border: 1px solid rgba(110,84,44,.18); border-radius: 10px;
        padding: 8px 12px; margin: 8px 0; color: #65462b;
      }
      #support-recovery { margin: 8px 0; border-top: 1px solid rgba(110,84,44,.18); padding-top: 4px; }
      #support-recovery summary { cursor: pointer; min-height: 32px; }
      #support-recovery label { margin: 4px 0; }
      #support-recovery .support-code-row { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
      #support-code-preview { margin: 0; min-width: 0; overflow-wrap: anywhere; }
      #support-copy-code, #support-restore, #support-restore-code, #support-success-dialog #support-success-copy {
        min-height: 44px; border: 1px solid rgba(110,84,44,.26); border-radius: 12px;
        background: #fffcf7; color: #65462b;
      }
      #support-copy-code, #support-restore { flex: 0 0 auto; padding: 0 12px; font: inherit; white-space: nowrap; }
      #support-copy-code:disabled, #support-restore:disabled { opacity: .55; cursor: default; }
      #support-restore-code { flex: 1; min-width: 0; padding: 6px 10px; font-size: 16px; }
      #support-success-dialog #support-success-copy { background: #f5e6c4; border-color: rgba(110,84,44,.4); color: #2b261f; }
      #support-copy-code:hover:not(:disabled), #support-restore:hover:not(:disabled), #support-restore-code:hover, #support-success-dialog #support-success-copy:hover {
        border-color: rgba(110,84,44,.4); background: #fff7e8;
      }
      #support-copy-code:focus-visible, #support-restore:focus-visible, #support-restore-code:focus, #support-success-dialog #support-success-copy:focus-visible {
        border-color: #b08a46; outline: 2px solid #b08a46; outline-offset: 2px;
      }
      #support-restore-status { margin: 4px 0; color: #65462b; }
      #support-success-copy-status { margin: 6px 0; color: #65462b; }
      .service-dialog-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin: 0 0 8px; }
      #support-dialog .service-dialog-head h2, #feedback-dialog .service-dialog-head h2, #support-success-dialog .service-dialog-head h2 { margin: 0; flex: 1; min-width: 0; }
      #feedback-title:focus, #support-success-title:focus { outline: none; }
      #support-dialog h2 { font-family: "Noto Serif SC", "Songti SC", "STSong", serif; font-size: 20px; line-height: 1.35; font-weight: 600; letter-spacing: .08em; color: #1b1814; }
      #support-success-dialog .service-dialog-x, #support-dialog .service-dialog-x, #feedback-dialog .service-dialog-x {
        flex: 0 0 auto; width: 36px; height: 36px; min-height: 36px; margin: -4px -6px 0 0; padding: 0;
        border: 1px solid transparent; border-radius: 10px; background: transparent; color: #7a6f62;
        font: 400 22px/1 system-ui, sans-serif; display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer; transition: background-color .2s ease, border-color .2s ease, color .2s ease;
      }
      #support-success-dialog .service-dialog-x:hover, #support-dialog .service-dialog-x:hover, #feedback-dialog .service-dialog-x:hover {
        background: #fff7e8; border-color: rgba(176,138,70,.35); color: #1b1814;
      }
      #support-success-dialog .service-dialog-x:focus-visible, #support-dialog .service-dialog-x:focus-visible, #feedback-dialog .service-dialog-x:focus-visible {
        outline: 2px solid #b08a46; outline-offset: 2px;
      }
      @media (max-width: 760px) {
        #support-success-dialog .service-dialog-x, #support-dialog .service-dialog-x, #feedback-dialog .service-dialog-x { width: 40px; height: 40px; min-height: 40px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #support-success-dialog .service-dialog-x, #support-dialog .service-dialog-x, #feedback-dialog .service-dialog-x { transition: none; }
      }
      @media screen {
        footer.site-notice { padding-bottom: 136px; }
      }
    `;
    document.body.appendChild(root);
    var $ = function (id) { return document.getElementById(id); };
    var legacyPendingKey = 'qimen_pending_order', pendingPrefix = legacyPendingKey + ':';
    var active, payment, restoration;
    var page = location.pathname.split('/').pop() || 'index.html';
    var anchorsByPage = {
      'index.html': ['#year', '#qmSetupTitle', '#qmPlateTitle'],
      'bazi.html': ['#resultArea .result-heading', '#historyPanel .history-toolbar', '#birthYear', '#birthTimeDisplay', '#homeTabs'],
      'liuyao.html': ['#questionSummary .question-summary-head', '#historyHome .history-tools', '#castTimePicker', '#castTime', '#lySteps'],
      'ziwei.html': ['#chart-title', '#entrySummaryText', '#birthYear', '#solarDate', '#lunarYear', '#input-title'],
      'daily.html': ['.daily-active-dt', '#activeDate', '#birthYear', '#profileBirthTime', '#profileTitle', '#profileIdentity']
    };
    function desktop() { return !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && window.innerWidth >= 768; }
    var drawer = $('service-drawer'), supportOpen = $('support-open'), expanded = false, progress = 0, touchStart;
    function setExpanded(value) {
      expanded = value;
      drawer.classList.toggle('service-collapsed', !desktop() && !expanded);
      drawer.classList.toggle('service-hidden', !desktop() && !expanded && progress <= 0);
      supportOpen.setAttribute('aria-expanded', String(desktop() || expanded));
    }
    function isObstructed() {
      if (!document.querySelector) return false;
      var selectors = [
        page === 'index.html' ? '.qm-sheet:not([hidden])' : '',
        page === 'bazi.html' ? '.bz-dict:not([hidden])' : '',
        page === 'ziwei.html' ? '.zw-dict:not([hidden])' : '',
        page === 'ziwei.html' && !desktop() ? '.zw.zw-sheet-open .detail-card' : '',
        '#siteGuideTour',
        '#yearWheelOverlay:not([hidden])'
      ];
      return selectors.some(function (sel) { return sel && document.querySelector(sel)?.getClientRects().length; });
    }
    function updateFloat(initial) {
      drawer.classList.toggle('service-mobile', !desktop());
      drawer.classList.toggle('service-obstructed', isObstructed());
      if (desktop()) { setExpanded(false); return; }
      var selectors = anchorsByPage[page] || [];
      var anchor;
      for (var selector of selectors) {
        anchor = Array.from(document.querySelectorAll(selector)).find(function (node) { return node.getClientRects().length; });
        if (anchor) break;
      }
      var start = anchor ? anchor.getBoundingClientRect().bottom + window.scrollY : window.innerHeight;
      var extent = document.documentElement?.scrollHeight;
      var maxScroll = extent === undefined ? Infinity : Math.max(0, extent - window.innerHeight);
      var span = Math.min(window.innerHeight * .5, maxScroll);
      start = Math.min(start, maxScroll - span);
      progress = !span ? 1 : initial === true && window.scrollY <= 0 ? 0 : Math.max(0, Math.min(1, (window.scrollY - start) / span));
      var dock = $('lyDock'), dockHeight = dock?.getClientRects?.().length ? dock.getBoundingClientRect().height : 0;
      drawer.style.setProperty('--service-bottom', Math.max(88, Math.ceil(dockHeight + 12)) + 'px');
      drawer.style.setProperty('--service-reveal', (37 * progress) + 'px');
      if (!progress) expanded = false;
      setExpanded(expanded);
    }
    drawer.addEventListener('touchstart', function (event) {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    drawer.addEventListener('touchend', function (event) {
      if (!desktop() && expanded && touchStart && event.changedTouches.length) {
        var dx = event.changedTouches[0].clientX - touchStart.clientX;
        var dy = event.changedTouches[0].clientY - touchStart.clientY;
        if (dx > 40 && dx > Math.abs(dy)) { setExpanded(false); supportOpen.focus(); }
      }
      touchStart = null;
    }, { passive: true });
    drawer.addEventListener('touchcancel', function () { touchStart = null; }, { passive: true });
    drawer.addEventListener('keydown', function (event) {
      if (!desktop() && event.key === 'Escape') { setExpanded(false); supportOpen.focus(); }
    });
    window.addEventListener('scroll', updateFloat, { passive: true });
    window.addEventListener('resize', updateFloat);
    updateFloat(true);
    if (window.requestAnimationFrame) {
      var scheduled = false;
      function refreshPosition() {
        if (scheduled) return;
        scheduled = true;
        window.requestAnimationFrame(function () { scheduled = false; updateFloat(); });
      }
      if (window.MutationObserver) new window.MutationObserver(function (records) {
        if (records.some(function (change) { return !root.contains(change.target); })) refreshPosition();
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
      if (window.ResizeObserver) {
        var resizeObserver = new window.ResizeObserver(refreshPosition);
        resizeObserver.observe(document.body);
        if ($('lyDock')) resizeObserver.observe($('lyDock'));
      }
    }
    function showPayment(order) {
      var link = document.createElement('a');
      link.href = order.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = desktop() ? '在新窗口打开' : '打开付款页';
      $('support-link').replaceChildren(link, document.createTextNode('。完成付款后返回本页，将自动确认。'));
      $('support-qr').hidden = $('support-scan').hidden = !desktop();
      if (desktop()) {
        var code = qrcode(0, 'M');
        code.addData(order.url); code.make();
        $('support-qr').innerHTML = code.createSvgTag({ scalable: true });
      }
    }
    function savedOrder(key) {
      try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (error) { return null; }
    }
    async function pendingKey(token) {
      if (!token) return '';
      var digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
      return pendingPrefix + Array.from(new Uint8Array(digest), function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
    }
    function savePending(owner, order) {
      var previous = owner.pending;
      owner.pending = order;
      if (!owner.key) return false;
      try {
        if (order) {
          var encoded = JSON.stringify(order);
          localStorage.setItem(owner.key, encoded);
          return localStorage.getItem(owner.key) === encoded;
        }
        if (savedOrder(owner.key)?.ref === previous?.ref) localStorage.removeItem(owner.key);
        if (owner.legacy?.ref === previous?.ref && savedOrder(legacyPendingKey)?.ref === previous?.ref) localStorage.removeItem(legacyPendingKey);
        if (owner.legacy?.ref === previous?.ref) owner.legacy = null;
        return true;
      } catch (error) { return false; }
    }
    function stopPoll(owner) {
      clearTimeout(owner.timer);
      var controller = owner.poll;
      owner.poll = null;
      if (controller) controller.abort();
    }
    function bindCredential(token, migrateLegacy) {
      if (active?.token === token) return active;
      if (active) {
        stopPoll(active);
        active.quota?.abort();
        if ($('support-success-dialog').open) $('support-success-dialog').close();
      }
      var owner = { token: token, key: '', pending: null, legacy: migrateLegacy && token ? savedOrder(legacyPendingKey) : null };
      active = owner;
      owner.ready = pendingKey(token).then(function (key) {
        if (active !== owner) return;
        owner.key = key;
        owner.pending = key ? savedOrder(key) : null;
        if (!owner.pending && owner.legacy) {
          if (savePending(owner, owner.legacy)) {
            try {
              if (savedOrder(legacyPendingKey)?.ref === owner.legacy.ref) localStorage.removeItem(legacyPendingKey);
              owner.legacy = null;
            } catch (error) {}
          }
        }
        if (owner.pending) void poll(owner);
      }).catch(function () {
        if (active === owner) {
          owner.pending = owner.legacy;
          if (owner.pending) void poll(owner);
        }
      });
      return owner;
    }
    function status(message) {
      var text = DeepSeekClient.publicText(message);
      $('service-status').textContent = text;
      $('support-status').textContent = text;
    }
    function expiryText(value) {
      return Number.isFinite(value) && value > 0
        ? new Date(value + 8 * 3600000).toISOString().slice(0, 16).replace('T', ' ') + '（北京时间）' : '';
    }
    function quotaMessage(error) {
      if (error.status === 401 || error.code === 'invalid_credential') return '当前凭证暂不可用。可核对或恢复凭证码。';
      if (error.status === 404 || error.code === 'not_found') return '当前服务暂未提供余额查询。';
      if (error.status === 429 || error.code === 'rate_limit') return '查询较频繁，稍后可再查看。';
      return '暂时查不到余额，网络恢复后可重新打开查看。';
    }
    function updateCodePreview(owner) {
      $('support-code-preview').textContent = owner.token
        ? owner.token.slice(0, 8) + ' ···· ' + owner.token.slice(-8)
        : '首次使用 AI 或发起支持时会生成凭证码。';
      $('support-copy-code').disabled = !owner.token;
    }
    async function refreshQuota(owner = active) {
      owner.quota?.abort();
      updateCodePreview(owner);
      var card = $('support-quota-card');
      if (!owner.token) {
        card.textContent = '使用 AI 时可领取免费次数。已有凭证码也可以在下方恢复。';
        return;
      }
      var controller = new AbortController();
      owner.quota = controller;
      card.textContent = '正在查看剩余次数…';
      try {
        var quota = await DeepSeekClient.getQuota({ signal: controller.signal });
        if (active !== owner || owner.quota !== controller || controller.signal.aborted) return;
        if (!quota || !Number.isFinite(quota.paid_remaining)) throw new Error();
        if (quota.has_paid) {
          var expiry = expiryText(quota.expires_at);
          card.textContent = '次数包剩余 ' + quota.paid_remaining + ' 次，不设每日上限' + (expiry ? '，有效至 ' + expiry : '。');
        } else {
          card.textContent = '今日可用免费次数 ' + quota.free_today_remaining + ' 次，免费池共剩 ' + quota.free_lifetime_remaining + ' 次。' +
            (quota.free_pool_limited ? ' 当前访问的共享免费额度已用完。' : '');
        }
      } catch (error) {
        if (active === owner && owner.quota === controller && !controller.signal.aborted) card.textContent = quotaMessage(error);
      }
    }
    async function poll(owner = active) {
      if (!owner || active !== owner || owner.poll || !owner.pending) return;
      clearTimeout(owner.timer);
      var current = owner.pending;
      var age = Date.now() - current.started;
      if (age >= 7 * 86400000) { savePending(owner, null); return; }
      if (age >= 600000) {
        if (!current.timedOut) {
          status('确认暂未完成，自动查询已停止；若已付款，后端每日对账会补发权益。');
          savePending(owner, { ...current, timedOut: true });
        }
        return;
      }
      var controller = new AbortController();
      owner.poll = controller;
      try {
        var result = await DeepSeekClient.request('/api/order-status?ref=' + encodeURIComponent(current.ref), { token: owner.token, signal: controller.signal });
        if (active !== owner || owner.pending !== current || owner.poll !== controller) return;
        var persisted = owner.key ? savedOrder(owner.key) : null;
        if (owner.key && persisted?.ref !== current.ref && (persisted || owner.legacy?.ref !== current.ref)) {
          owner.pending = persisted;
          if ($('support-dialog').open) showCurrentPayment(owner);
          if (persisted) owner.timer = setTimeout(function () { return poll(owner); }, 0);
          return;
        }
        if (result.status === 'paid') {
          if (window.SiteAnalytics) window.SiteAnalytics.track('打赏到账');
          status('感谢支持，心意已收到。');
          var expiry = expiryText(result.expires_at);
          $('support-success-detail').textContent = typeof result.remaining === 'number' ? 'AI 次数包剩余 ' + result.remaining + ' 次' + (expiry ? '，有效至 ' + expiry : '') : '';
          $('support-success-copy-status').textContent = '';
          if ($('support-dialog').open) $('support-dialog').close();
          savePending(owner, null);
          $('support-success-dialog').showModal();
          $('support-success-title')?.focus?.();
          if (owner.quota) owner.quota.abort();
        } else if (result.status === 'refunded') {
          status('该订单已退款，对应权益已撤回。');
          savePending(owner, null);
          if ($('support-dialog').open) void refreshQuota(owner);
        } else owner.timer = setTimeout(function () { return poll(owner); }, 5000);
      } catch (error) {
        if (active === owner && owner.pending === current && owner.poll === controller) status(error.message);
      } finally {
        if (owner.poll === controller) owner.poll = null;
      }
    }
    async function copyCredential(statusId) {
      var token = active.token, message = $(statusId);
      if (!token) { message.textContent = '当前没有可复制的凭证码。'; return; }
      try {
        try { await navigator.clipboard.writeText(token); }
        catch (error) {
          if (active.token !== token) return;
          var textarea = document.createElement('textarea');
          textarea.value = token;
          textarea.readOnly = true;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          var dialog = statusId === 'support-success-copy-status' ? $('support-success-dialog') : $('support-dialog');
          var focused = document.activeElement;
          dialog.appendChild(textarea);
          try { textarea.select(); if (!document.execCommand('copy')) throw new Error(); }
          finally { textarea.remove(); focused?.focus?.(); }
        }
        if (active.token === token) message.textContent = '凭证码已复制，请妥善保管。';
      } catch (error) { if (active.token === token) message.textContent = '复制未成功，请检查浏览器剪贴板权限。'; }
    }
    function cancelRestore() {
      if (!restoration) return;
      restoration.abort();
      restoration = null;
      $('support-restore').disabled = false;
    }
    async function restoreCredential() {
      var message = $('support-restore-status'), input = $('support-restore-code');
      if (payment) { message.textContent = '请等当前付款操作完成后再恢复凭证。'; return; }
      var token = DeepSeekClient.normalizeCredential(input.value), owner = active;
      if (!token) { message.textContent = '请检查凭证码格式。'; return; }
      cancelRestore();
      if (token === owner.token) {
        message.textContent = '已在使用此凭证，正在刷新余额。';
        input.value = '';
        void refreshQuota(owner);
        return;
      }
      var controller = new AbortController();
      restoration = controller;
      $('support-restore').disabled = true;
      message.textContent = '正在验证凭证…';
      function current() { return active === owner && restoration === controller && !payment && !controller.signal.aborted; }
      try {
        var verified = await DeepSeekClient.verifyCredential(token, { signal: controller.signal });
        if (!current()) return;
        if (!verified || !Number.isFinite(verified.paid_remaining)) throw new Error();
        await owner.ready;
        var previous = null;
        if (owner.token) {
          try { previous = await DeepSeekClient.getQuota({ signal: controller.signal }); } catch (error) {}
        }
        if (!current()) return;
        if (owner.token && (owner.pending || owner.legacy || !Number.isFinite(previous?.paid_remaining) || previous.paid_remaining > 0)) {
          if (!window.confirm('当前凭证有付费次数、未结订单或余额暂不可确认。请先复制保存旧码。已备份并确认切换吗？')) {
            message.textContent = '已保留当前凭证，可先复制旧码。';
            return;
          }
        }
        if (!current() || DeepSeekClient.getStoredCredential() !== owner.token) return;
        DeepSeekClient.applyCredential(token, { expectedCredential: owner.token });
        input.value = '';
        message.textContent = '已恢复凭证，正在刷新余额。';
      } catch (error) {
        if (!current()) return;
        if (error.status === 401 || error.code === 'invalid_credential') message.textContent = '待恢复的凭证码无效，当前凭证未切换。';
        else message.textContent = ['credential_storage', 'credential_changed'].includes(error.code) ? error.message : quotaMessage(error);
      } finally {
        if (restoration === controller) {
          restoration = null;
          $('support-restore').disabled = false;
        }
      }
    }
    function showCurrentPayment(owner) {
      $('support-link').replaceChildren();
      $('support-qr').replaceChildren();
      $('support-qr').hidden = $('support-scan').hidden = true;
      var order = owner.pending;
      if (order?.url && order.amount === '6' && Date.now() - order.started < 600000) showPayment(order);
    }
    bindCredential(DeepSeekClient.getStoredCredential(), true);
    window.addEventListener('qimen:credential', function (event) {
      var reason = event.detail?.reason;
      if (reason !== 'issued') {
        cancelRestore();
        if (payment) payment.controller.abort();
      }
      var owner = bindCredential(DeepSeekClient.getStoredCredential(), false);
      updateCodePreview(owner);
      if ($('support-dialog').open) {
        if (reason !== 'issued') {
          showCurrentPayment(owner);
          status('');
          void owner.ready.then(function () {
            if (active === owner && $('support-dialog').open) showCurrentPayment(owner);
          });
        }
        void refreshQuota(owner);
      }
    });
    window.addEventListener('storage', function (event) {
      var owner = active;
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (!owner.key || (event.key !== owner.key && event.key !== null)) return;
      var saved = savedOrder(owner.key);
      if (saved?.ref === owner.pending?.ref && saved?.started === owner.pending?.started) return;
      stopPoll(owner);
      owner.pending = saved;
      if ($('support-dialog').open) showCurrentPayment(owner);
      void poll(owner);
    });
    $('support-copy-code').onclick = function () { return copyCredential('support-restore-status'); };
    $('support-success-copy').onclick = function () { return copyCredential('support-success-copy-status'); };
    $('support-restore').onclick = restoreCredential;
    $('support-dialog').addEventListener('close', function () {
      cancelRestore();
      active.quota?.abort();
      $('support-restore-code').value = '';
    });
    $('feedback-open').onclick = function () { $('feedback-status').textContent = ''; $('feedback-dialog').showModal(); $('feedback-title')?.focus?.(); };
    $('feedback-close').onclick = function () { $('feedback-dialog').close(); };
    $('feedback-close-x').onclick = function () { $('feedback-dialog').close(); };
    $('feedback-form').onsubmit = async function (event) {
      event.preventDefault();
      var form = event.currentTarget, content = form.elements.content.value.trim();
      if (!content) { $('feedback-status').textContent = '请填写反馈内容。'; form.elements.content.focus(); return; }
      $('feedback-submit').disabled = true;
      try {
        var page = location.pathname.split('/').pop() || 'index.html';
        await DeepSeekClient.request('/api/feedback', { method: 'POST', auth: false, body: {
          type: form.elements.type.value, content: content, contact: form.elements.contact.value.trim(), page: page
        } });
        if (window.SiteAnalytics) window.SiteAnalytics.track('反馈提交');
        form.reset(); $('feedback-status').textContent = '反馈已提交。';
      } catch (error) { $('feedback-status').textContent = DeepSeekClient.publicText(error.message); }
      finally { $('feedback-submit').disabled = false; }
    };
    var customAmount = false;
    function confirmAmount() {
      var amount = customAmount ? $('support-amount').value.trim() : '6';
      if (!/^\d{1,9}$/.test(amount) || Number(amount) < 6) {
        status('支持金额最低 6 元，请填写正整数'); return;
      }
      amount = String(Number(amount));
      $('support-amount').value = amount;
      $('support-amount-display').textContent = amount;
      return amount;
    }
    $('support-custom').onclick = function () {
      customAmount = true;
      $('support-custom-field').hidden = false;
      $('support-amount').focus();
    };
    $('support-amount').onblur = confirmAmount;
    $('support-amount').onchange = confirmAmount;
    $('support-open').onclick = function () {
      if (!desktop() && !expanded) { if (progress > 0) setExpanded(true); return; }
      customAmount = false;
      $('support-default').hidden = false;
      $('support-custom-field').hidden = true;
      $('support-amount').value = '6';
      $('support-amount-display').textContent = '6';
      $('support-custom').textContent = '自定义';
      if (window.SiteAnalytics) window.SiteAnalytics.track('点击打赏');
      $('support-dialog').showModal();
      $('support-pay').textContent = desktop() ? '生成付款二维码' : '打开付款页';
      $('support-recovery').open = false;
      $('support-restore-status').textContent = '';
      var owner = active, shownOrder = owner.pending;
      showCurrentPayment(owner);
      void refreshQuota(owner);
      void owner.ready.then(function () {
        if (active !== owner || !$('support-dialog').open) return;
        if (owner.pending !== shownOrder) showCurrentPayment(owner);
        void poll(owner);
      });
    };
    $('support-success-close').onclick = function () { $('support-success-dialog').close(); };
    $('support-success-close-x').onclick = function () { $('support-success-dialog').close(); };
    $('support-close').onclick = function () { $('support-dialog').close(); };
    $('support-close-x').onclick = function () { $('support-dialog').close(); };
    $('support-pay').onclick = async function () {
      if (payment) return;
      var amount = confirmAmount();
      if (!amount) return;
      cancelRestore();
      var work = { controller: new AbortController() };
      payment = work;
      $('support-restore').disabled = $('support-pay').disabled = true;
      var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      var paymentWindow = mobile ? window.open('about:blank', '_blank') : null;
      var handedOff = false;
      if (paymentWindow) paymentWindow.opener = null;
      if (desktop()) {
        $('support-qr').replaceChildren(); $('support-link').replaceChildren();
        status('正在打开支持页…');
      }
      try {
        var owner = active;
        await owner.ready;
        if (work.controller.signal.aborted || active !== owner) return;
        var pending = owner.pending;
        var order = pending?.amount === amount && Date.now() - pending.started < 600000 ? pending : null;
        if (!order) {
          try {
            order = await DeepSeekClient.request('/api/order', { method: 'POST', body: { amount: amount },
              ...(owner.token ? { token: owner.token } : {}), signal: work.controller.signal });
          } catch (error) {
            if (!work.controller.signal.aborted && window.SiteAnalytics) window.SiteAnalytics.track('打赏建单失败');
            throw error;
          }
          if (work.controller.signal.aborted || (owner.token && active !== owner)) return;
          owner = active; // First order may have just issued a credential.
          await owner.ready;
          if (active !== owner || work.controller.signal.aborted) return;
          if (window.SiteAnalytics) window.SiteAnalytics.track('打赏建单成功');
          stopPoll(owner);
          var previous = owner.pending;
          if (!savePending(owner, { ref: order.ref, url: order.url, amount: amount, started: Date.now() })) {
            owner.pending = previous;
            void poll(owner);
            throw new Error('本机暂时无法保存待查订单，请检查浏览器存储后再付款。');
          }
        }
        showPayment(order);
        status('等待付款，正在自动确认…');
        if (mobile) {
          if (paymentWindow) { paymentWindow.location.href = order.url; handedOff = true; }
          else location.assign(order.url);
        }
        void poll(owner);
      } catch (error) {
        if (!work.controller.signal.aborted) status(error.message);
      } finally {
        if (paymentWindow && !handedOff) paymentWindow.close();
        if (payment === work) {
          payment = null;
          $('support-restore').disabled = $('support-pay').disabled = false;
        }
      }
    };
    document.addEventListener('visibilitychange', function () { if (!document.hidden) void poll(); });
    window.addEventListener('focus', function () { void poll(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
