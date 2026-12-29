#import <React/RCTViewManager.h>

// Registers the Swift view manager, its props, and the configure method with the RN bridge.
@interface RCT_EXTERN_MODULE(MeldWidgetManager, RCTViewManager)

RCT_EXPORT_VIEW_PROPERTY(order, NSDictionary)
RCT_EXPORT_VIEW_PROPERTY(applePay, NSDictionary)
RCT_EXPORT_VIEW_PROPERTY(theme, NSDictionary)
RCT_EXPORT_VIEW_PROPERTY(onReady, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onPaymentSubmitted, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onStatusChange, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onCancel, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onError, RCTDirectEventBlock)

@end
